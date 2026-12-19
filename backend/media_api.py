"""Small local clips only. Fixed input demuxers, no URLs, shell or custom filters."""
import asyncio
import json
import shutil
import tempfile
from pathlib import Path
from typing import Literal
from fastapi import APIRouter, HTTPException, Request, Response, Query
from store import root

router=APIRouter()
gate=asyncio.Lock()
limit=100*1024**2
sizes={'landscape':'1280:720','portrait':'720:1280','square':'1080:1080','compact':'854:480'}

async def run(request,exe,*args):
    command=shutil.which(exe)
    if not command:
        raise HTTPException(503,exe+' missing on PATH.')
    proc=await asyncio.create_subprocess_exec(command,'-v','error',*args,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL)
    task=asyncio.create_task(proc.communicate())
    try:
        for _ in range(900):
            if task.done():
                if proc.returncode:
                    raise HTTPException(422,'Unsupported clip or missing audio/video track.')
                return task.result()[0]
            if await request.is_disconnected():
                raise HTTPException(499,'Cancelled')
            await asyncio.sleep(.2)
        raise HTTPException(408,'Processing exceeded three minutes. Select a shorter clip.')
    finally:
        if proc.returncode is None:
            proc.kill()
        await task

@router.post('/api/media')
async def media(request:Request, source:Literal['mp4','mov','mp3','wav'],
                output:Literal['info','landscape','portrait','square','compact','mp3','wav']='info',
                start:float=Query(0,ge=0,le=86400), seconds:float=Query(30,gt=0,le=300),
                volume:float=Query(1,ge=0,le=2)):
    if gate.locked(): raise HTTPException(409,'Another clip is processing.')
    async with gate:
        with tempfile.TemporaryDirectory(dir=root/'temp') as folder:
            path=Path(folder)/'input'
            with path.open('wb') as f:
                async for chunk in request.stream():
                    if f.tell()+len(chunk)>limit: raise HTTPException(413,'Use clips under 100 MiB.')
                    f.write(chunk)
            fmt='mov' if source in ('mp4','mov') else source
            inp=['-protocol_whitelist','file','-f',fmt]
            if fmt=='mov': inp+=['-enable_drefs','0','-use_absolute_path','0']
            if output=='info':
                result=await run(request,'ffprobe',*inp,'-show_entries','format=duration:stream=codec_name,width,height,sample_rate','-of','json',str(path))
                return json.loads(result)
            video=output in sizes
            ext='mp4' if video else output
            dest=Path(folder)/('result.'+ext)
            opts=['-af',f'volume={volume}','-map_metadata','-1','-map_chapters','-1','-sn','-dn']
            if video:
                size=sizes[output]
                opts+=['-map','0:v:0','-map','0:a:0?','-vf',f'scale={size}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad={size}:(ow-iw)/2:(oh-ih)/2,setsar=1',
                       '-pix_fmt','yuv420p','-c:v','libx264','-threads','2','-preset','veryfast','-crf','28' if output=='compact' else '23','-c:a','aac']
            else:
                opts+=['-map','0:a:0','-vn','-ac','2','-ar','44100','-c:a','libmp3lame' if output=='mp3' else 'pcm_s16le']
            await run(request,'ffmpeg','-nostdin','-threads','2',*inp,'-ss',str(start),'-i',str(path),'-t',str(seconds),*opts,'-fs',str(limit),str(dest))
            if not dest.exists() or not 0<dest.stat().st_size<limit:
                raise HTTPException(422,'Empty or oversized output. Check the time range.')
            return Response(dest.read_bytes(),media_type='application/octet-stream')

