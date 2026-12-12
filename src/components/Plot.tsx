import { useEffect, useRef } from 'react'
import Plotly from 'plotly.js-dist-min'

type Props={title:string,x:number[],y:number[],y2?:number[],yLabel:string}
export default function Plot({title,x,y,y2,yLabel}:Props){
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!ref.current)return
    const traces:any[]=[{x,y,type:'scatter',mode:y.length>30?'lines':'lines+markers',name:'Numerical',line:{color:'#69e3cf',width:2}}]
    if(y2) traces.push({x,y:y2,type:'scatter',mode:'lines',name:'Analytical',line:{color:'#9c8cff',width:2,dash:'dash'}})
    Plotly.react(ref.current,traces,{title:{text:title,font:{color:'#dce7e4',size:14}},paper_bgcolor:'transparent',plot_bgcolor:'transparent',margin:{l:58,r:20,t:45,b:45},font:{color:'#dce7e4',family:'Inter, sans-serif'},xaxis:{gridcolor:'#203033',color:'#8fa39f'},yaxis:{title:{text:yLabel},gridcolor:'#203033',color:'#8fa39f'},legend:{font:{color:'#dce7e4'},orientation:'h'}},{responsive:true})
  },[title,x,y,y2,yLabel])
  return <div ref={ref} style={{width:'100%',height:330}}/>
}
