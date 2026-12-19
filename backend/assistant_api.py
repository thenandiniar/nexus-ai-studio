import asyncio
import httpx
import psutil
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

router=APIRouter()
base='http://127.0.0.1:11434'
gate=asyncio.Lock()

class Chat(BaseModel):
    model:str=Field(max_length=150)
    prompt:str=Field(min_length=1,max_length=4500)

@router.get('/api/models')
async def models():
    try:
        async with httpx.AsyncClient(timeout=2,trust_env=False) as c:
            data=(await c.get(base+'/api/tags')).raise_for_status().json()
            return [dict(name=m['name'],size=m['size']) for m in data['models']]
    except (httpx.HTTPError,ValueError,KeyError,TypeError):
        raise HTTPException(503,'Start Ollama or use manual mode.')

@router.post('/api/chat')
async def chat(body:Chat,request:Request):
    if gate.locked():
        raise HTTPException(409,'A model is busy.')
    async with gate:
        model=next((m for m in await models() if m['name']==body.model),None)
        if not model or body.model!='qwen2.5:1.5b':
            raise HTTPException(422,'Only local qwen2.5:1.5b is enabled in this build.')
        if psutil.virtual_memory().available < max(3*2**30,model['size']*2):
            raise HTTPException(503,'Low free memory. Close applications or use manual mode.')
        try:
            async with httpx.AsyncClient(timeout=90,trust_env=False) as c:
                task=asyncio.create_task(c.post(base+'/api/generate',json=dict(model=body.model,prompt=body.prompt,stream=False,keep_alive=0,options=dict(num_ctx=2048,num_predict=300))))
                try:
                    while not task.done():
                        if await request.is_disconnected():
                            raise HTTPException(499,'Cancelled')
                        await asyncio.sleep(.2)
                    answer=task.result().raise_for_status().json()['response']
                    if not isinstance(answer,str) or not answer.strip():
                        raise ValueError()
                    return answer
                finally:
                    if not task.done():
                        task.cancel()
                        await asyncio.gather(task,return_exceptions=True)
        except (httpx.HTTPError,ValueError,KeyError,TypeError):
            raise HTTPException(503,'Local generation failed or timed out. Your prompt is still available.')
