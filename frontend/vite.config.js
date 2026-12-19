import tailwind from '@tailwindcss/vite'
export default ({mode})=>({base:'./',plugins:[tailwind()],build:{outDir:mode==='demo'?'web-dist':'dist'}})
