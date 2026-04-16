import { useState } from "react";

const C = {
  bg:"#020911", card:"#09182a", border:"#0c1d2e",
  text:"#d0e4f7", muted:"#2e6090", accent:"#3a8fd4",
  green:"#27ae60", red:"#e74c3c", yellow:"#f39c12", purple:"#8e44ad"
};
const fmt = v => v===null||v===undefined?"—":Math.abs(v)>=1e6?(Math.abs(v)/1e6).toFixed(2)+"M":Math.abs(v)>=1e3?(Math.abs(v)/1e3).toFixed(0)+"K":String(Math.round(Math.abs(v)));
const fmtS = (v,pos=false) => v===null||v===undefined?"—":(pos&&v>0?"+":v<0?"-":"")+fmt(Math.abs(v));
const varP = (a,f) => f&&a!==null?((a-f)/Math.abs(f)*100).toFixed(1)+"%":"—";
const varC = (a,f,lower=false) => a===null?"#1e4060":lower?(a<=f?C.green:C.red):(a>=f?C.green:C.red);

// ══════ الأرقام الصحيحة بعد التصحيح ══════
const MONTHLY = [
  // يناير — مكتمل
  { m:"يناير",  q:"Q1",
    revF:2121906,  revA:1845287,
    expF:1130523,  expA:1092104,
    gpF:1334811,   gpA:1137285,
    profF:79288,   profA:-54819,
    done:true, note:"" },
  // فبراير — مكتمل
  { m:"فبراير", q:"Q1",
    revF:1961017,  revA:1277445,
    expF:1099066,  expA:978337,
    gpF:1223336,   gpA:773528,
    profF:-730,    profA:-304809,
    done:true, note:"" },
  // مارس — إيرادات فعلية موجودة، المصاريف لم تُدخل بعد
  { m:"مارس",   q:"Q1",
    revF:1099135,  revA:1201651,
    expF:1018929,  expA:null,
    gpF:603735,    gpA:1201651,
    profF:-540194, profA:null,
    done:false, note:"⏳ مصاريف مارس لم تُدخل بعد" },
  // Q2
  { m:"أبريل",  q:"Q2", revF:1997447, revA:null, expF:1104945, expA:null, gpF:1374028, gpA:null, profF:144084,  profA:null, done:false, current:true },
  { m:"مايو",   q:"Q2", revF:2192341, revA:null, expF:1147488, expA:null, gpF:1507849, gpA:null, profF:235360,  profA:null, done:false },
  { m:"يونيو",  q:"Q2", revF:1753436, revA:null, expF:1111201, expA:null, gpF:1340779, gpA:null, profF:104578,  profA:null, done:false },
  // Q3
  { m:"يوليو",  q:"Q3", revF:1849397, revA:null, expF:1133006, expA:null, gpF:1382790, gpA:null, profF:124784,  profA:null, done:false },
  { m:"أغسطس",  q:"Q3", revF:1848580, revA:null, expF:1116877, expA:null, gpF:1401664, gpA:null, profF:159787,  profA:null, done:false },
  { m:"سبتمبر", q:"Q3", revF:2049216, revA:null, expF:1127627, expA:null, gpF:1539616, gpA:null, profF:286989,  profA:null, done:false },
  // Q4
  { m:"أكتوبر", q:"Q4", revF:2050448, revA:null, expF:1115108, expA:null, gpF:1528765, gpA:null, profF:288658,  profA:null, done:false },
  { m:"نوفمبر", q:"Q4", revF:1742956, revA:null, expF:1099465, expA:null, gpF:1433137, gpA:null, profF:208672,  profA:null, done:false },
  { m:"ديسمبر", q:"Q4", revF:1786901, revA:null, expF:1115071, expA:null, gpF:1438442, gpA:null, profF:198370,  profA:null, done:false },
];

// مصادر الإيرادات Q1 الصحيحة
const SOURCES_Q1 = [
  { name:"شرمبلس 🦐",  jF:1340577,jA:1119543, fF:1318294,fA:769691,  mF:535297, mA:899266,  color:"#2980b9" },
  { name:"كاتسو 🥪",   jF:330494, jA:351075,  fF:296930, fA:259815,  mF:231345, mA:279227,  color:"#e67e22" },
  { name:"B2B 🏢",     jF:403390, jA:333021,  fF:282373, fA:203772,  mF:141186, mA:null,    color:"#27ae60" },
  { name:"فرنشايز 🏪", jF:47716,  jA:41648,   fF:40805,  fA:44167,   mF:46023,  mA:23158,   color:"#16a085" },
];

// Q1 إجماليات صحيحة
const Q1 = {
  revF: 2121906+1961017+1099135,  // 5,182,058
  revA: 1845287+1277445+1201651,  // 4,324,383
  profF: 79288-730-540194,         // -461,636
  profA_jan_feb: -54819-304809,    // -359,628 (يناير+فبراير فقط — مارس ناقص)
};

// المصاريف الرئيسية
const EXPENSES = [
  { name:"رواتب",           jF:428387,jA:390553, fF:428387,fA:405471, color:"#e74c3c" },
  { name:"إيجارات",         jF:144895,jA:141123, fF:144895,fA:141123, color:"#f39c12" },
  { name:"تسويق",           jF:89309, jA:105476, fF:89309, fA:88288,  color:"#8e44ad" },
  { name:"عمولات توصيل",    jF:103272,jA:103386, fF:99821, fA:76177,  color:"#2980b9" },
  { name:"إقامات",          jF:71852, jA:72012,  fF:71852, fA:72012,  color:"#16a085" },
  { name:"COGS شرمبلس",     jF:489311,jA:459013, fF:481177,fA:315573, color:"#e67e22" },
];

// Q2 خطة
const Q2_PLAN = [
  { m:"أبريل",  revF:1997447,  profF:144084,  color:C.accent,
    actions:["إطلاق Spicy Smoked Roll (22 أبريل)","تسجيل مصاريف مارس في الملف","متابعة إطلاق Shrimp Pasta"] },
  { m:"مايو",   revF:2192341,  profF:235360,  color:C.yellow,
    actions:["إطلاق نظام B2B (زايا) تجريبياً","أعلى شهر في H1 — حملة تسويقية","حل إنترنت المستودع نهائياً"] },
  { m:"يونيو",  revF:1753436,  profF:104578,  color:C.green,
    actions:["مراجعة نصف العام (Mid-Year Review)","تقييم أثر المنتجات الجديدة","تحديث خارطة الطريق لـ H2"] },
];

const Q2_KPIS = [
  { name:"إيرادات Q2 المستهدفة",  v:"5.94M",  note:"أبريل+مايو+يونيو",     c:C.accent },
  { name:"ربح Q2 المستهدف",       v:"+484K",  note:"أول ربع رابح في 2026", c:C.green  },
  { name:"B2B Q2",                v:"1.30M",  note:"نمو 52% عن Q1",         c:C.green  },
  { name:"COGS شرمبلس الهدف",     v:"≤36.5%", note:"كان 41% في يناير",      c:C.yellow },
];

// ══════ COMPONENTS ══════
const Tab = ({label,active,onClick,dot}) => (
  <button onClick={onClick} style={{padding:"7px 14px",background:active?"#0f2840":"transparent",color:active?C.accent:C.muted,border:`1px solid ${active?C.accent:C.border}`,borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:active?700:400,display:"flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
    {label}{dot&&<span style={{width:7,height:7,borderRadius:"50%",background:C.red,display:"inline-block"}}/>}
  </button>
);
const Card = ({children,style={}}) => <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"15px 18px",...style}}>{children}</div>;
const ST = ({c,children}) => <div style={{fontSize:13,fontWeight:800,color:c||C.accent,marginBottom:12}}>{children}</div>;

// ══════ VIEWS ══════

function Overview() {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      {/* تصحيح مهم */}
      <Card style={{background:"rgba(243,156,18,0.06)",border:`1px solid ${C.yellow}44`}}>
        <ST c={C.yellow}>⚠️ تصحيح قراءة الملف — مارس 2026</ST>
        <div style={{fontSize:12,color:C.text,lineHeight:1.8}}>
          مصاريف مارس الفعلية <b style={{color:C.yellow}}>لم تُدخل بعد</b> في الملف — لذلك يظهر "صافي الربح = مجمل الربح = 1.2M" وهو رقم <b style={{color:C.red}}>غير مكتمل</b>.
          الإيرادات الفعلية لمارس صحيحة (1.2M)، لكن لا يمكن احتساب الربح الحقيقي حتى تُدخَل المصاريف.
        </div>
      </Card>

      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
        {[
          {l:"إيرادات Q1 الفعلي",     v:fmt(Q1.revA),  sub:`vs موازنة ${fmt(Q1.revF)}`,           c:varC(Q1.revA,Q1.revF)},
          {l:"خسارة يناير+فبراير",    v:fmtS(Q1.profA_jan_feb), sub:"مارس: ناقص المصاريف",       c:C.red},
          {l:"إيرادات مارس الفعلي",   v:fmt(1201651),  sub:"تجاوز الموازنة +68% ✅",              c:C.green},
          {l:"هدف Q2",                v:"5.94M",        sub:"أبريل+مايو+يونيو",                   c:C.accent},
        ].map((k,i)=>(
          <Card key={i} style={{textAlign:"center",padding:"12px 14px"}}>
            <div style={{fontSize:9,color:C.muted,marginBottom:3}}>{k.l}</div>
            <div style={{fontSize:18,fontWeight:900,color:k.c}}>{k.v}</div>
            <div style={{fontSize:9,color:C.muted,marginTop:2}}>{k.sub}</div>
          </Card>
        ))}
      </div>

      {/* مصادر إيرادات Q1 */}
      <Card>
        <ST>📊 مصادر الإيرادات — فعلي Q1 vs الموازنة</ST>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
            <thead><tr style={{color:C.muted,borderBottom:`1px solid ${C.border}`}}>
              {["المصدر","يناير موازنة","يناير فعلي","فبراير موازنة","فبراير فعلي","مارس موازنة","مارس فعلي"].map((h,i)=>(
                <th key={i} style={{padding:"6px 10px",textAlign:"center"}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {SOURCES_Q1.map((r,i)=>(
                <tr key={i} style={{borderBottom:`1px solid #080f1a`,background:i%2?"#040c17":"transparent"}}>
                  <td style={{padding:"7px 10px",fontWeight:700,color:C.text}}><span style={{color:r.color}}>●</span> {r.name}</td>
                  <td style={{padding:"6px 8px",textAlign:"center",color:C.muted,fontSize:10}}>{fmt(r.jF)}</td>
                  <td style={{padding:"6px 8px",textAlign:"center",fontWeight:700,color:varC(r.jA,r.jF)}}>{fmt(r.jA)} <span style={{fontSize:9,color:C.muted}}>{varP(r.jA,r.jF)}</span></td>
                  <td style={{padding:"6px 8px",textAlign:"center",color:C.muted,fontSize:10}}>{fmt(r.fF)}</td>
                  <td style={{padding:"6px 8px",textAlign:"center",fontWeight:700,color:varC(r.fA,r.fF)}}>{fmt(r.fA)} <span style={{fontSize:9,color:C.muted}}>{varP(r.fA,r.fF)}</span></td>
                  <td style={{padding:"6px 8px",textAlign:"center",color:C.muted,fontSize:10}}>{fmt(r.mF)}</td>
                  <td style={{padding:"6px 8px",textAlign:"center",fontWeight:700,color:r.mA?varC(r.mA,r.mF):"#1e4060"}}>{r.mA?`${fmt(r.mA)} ${varP(r.mA,r.mF)}`:"—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Chart */}
      <Card>
        <ST>📅 الربح/الخسارة الشهرية 2026 — موازنة + فعلي Q1</ST>
        <div style={{display:"flex",gap:3,alignItems:"flex-end",height:110}}>
          {MONTHLY.map((m,i)=>{
            const mx=600000;
            const fh=Math.abs(m.profF)/mx*90;
            const ah=m.profA!==null?Math.abs(m.profA)/mx*90:0;
            const qC = m.q==="Q1"?C.green:m.q==="Q2"?C.accent:m.q==="Q3"?C.yellow:C.purple;
            return (
              <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:1}}>
                {m.current&&<div style={{fontSize:7,color:C.yellow,fontWeight:900}}>▼</div>}
                {!m.current&&<div style={{fontSize:7,color:"transparent"}}>.</div>}
                <div style={{width:"100%",display:"flex",gap:1,alignItems:"flex-end",height:90,background:m.current?"rgba(58,143,212,0.05)":"transparent",borderRadius:3}}>
                  <div style={{flex:1,height:fh,background:m.profF>=0?"#1a5a8a":"#7a1a1a",borderRadius:"3px 3px 0 0",minHeight:2}}/>
                  {m.profA!==null&&<div style={{flex:1,height:ah,background:m.profA>=0?C.green:C.red,borderRadius:"3px 3px 0 0",minHeight:2,opacity:m.note?"0.4":1}}/>}
                  {m.note&&m.profA===null&&<div style={{flex:1,height:10,background:C.yellow+"44",borderRadius:"3px 3px 0 0"}}/>}
                </div>
                <div style={{fontSize:7,color:m.current?C.yellow:qC,fontWeight:m.current?700:400}}>{m.m.slice(0,3)}</div>
              </div>
            );
          })}
        </div>
        <div style={{display:"flex",gap:12,marginTop:6,fontSize:10,color:C.muted,flexWrap:"wrap"}}>
          <span>■ <span style={{color:"#1a5a8a"}}>موازنة</span></span>
          <span>■ <span style={{color:C.green}}>فعلي ربح</span></span>
          <span>■ <span style={{color:C.red}}>فعلي خسارة</span></span>
          <span>■ <span style={{color:C.yellow+"88"}}>ناقص (لم يكتمل)</span></span>
        </div>
      </Card>

      {/* المصاريف */}
      <Card>
        <ST>💸 المصاريف الرئيسية — يناير وفبراير الفعلي</ST>
        <div style={{display:"flex",flexDirection:"column",gap:9}}>
          {EXPENSES.map((e,i)=>{
            const maxV = Math.max(...EXPENSES.map(x=>Math.max(x.jF||0,x.jA||0,x.fF||0,x.fA||0)));
            return (
              <div key={i}>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
                  <b style={{color:C.text}}>{e.name}</b>
                  <span style={{color:C.muted,fontSize:10}}>
                    يناير: <b style={{color:varC(e.jA,e.jF,true)}}>{fmt(e.jA)}</b> (موازنة {fmt(e.jF)}) &nbsp;|&nbsp;
                    فبراير: <b style={{color:varC(e.fA,e.fF,true)}}>{fmt(e.fA)}</b> (موازنة {fmt(e.fF)})
                  </span>
                </div>
                <div style={{display:"flex",gap:2,height:5}}>
                  <div style={{flex:e.jF/maxV,background:e.color+"55",borderRadius:3}}/>
                  <div style={{flex:e.jA/maxV,background:e.color,borderRadius:3}}/>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function Q2View() {
  const [sts,setSts] = useState(()=>({0:"⏳",1:"⏳",2:"⏳",3:"⏳",4:"⏳",5:"⏳",6:"⏳",7:"⏳",8:"⏳"}));
  const toggle = i => setSts(p=>({...p,[i]:p[i]==="⏳"?"🔄":p[i]==="🔄"?"✅":"⏳"}));
  let gi=0;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      {/* Q2 KPIs */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
        {Q2_KPIS.map((k,i)=>(
          <Card key={i} style={{textAlign:"center",padding:"12px 14px",borderTop:`3px solid ${k.c}`}}>
            <div style={{fontSize:9,color:C.muted,marginBottom:3}}>{k.name}</div>
            <div style={{fontSize:18,fontWeight:900,color:k.c}}>{k.v}</div>
            <div style={{fontSize:9,color:C.muted,marginTop:2}}>{k.note}</div>
          </Card>
        ))}
      </div>

      {/* الأشهر الثلاثة */}
      {Q2_PLAN.map((m,mi)=>(
        <Card key={mi} style={{border:`1px solid ${m.color}22`}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:900,color:m.color}}>{m.m} 2026</div>
            <div style={{display:"flex",gap:10,fontSize:11,color:C.muted}}>
              <span>إيرادات: <b style={{color:C.text}}>{fmt(m.revF)}</b></span>
              <span>ربح مخطط: <b style={{color:m.profF>=0?C.green:C.red}}>{fmtS(m.profF,true)}</b></span>
            </div>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:5}}>
            {m.actions.map((act,ai)=>{
              const idx=gi++;
              const st=sts[idx];
              const sc=st==="✅"?C.green:st==="🔄"?C.yellow:C.muted;
              return (
                <div key={ai} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",background:"#040c17",borderRadius:8}}>
                  <div style={{fontSize:12,color:C.text,flex:1}}>{act}</div>
                  <button onClick={()=>toggle(idx)} style={{background:sc+"18",border:`1px solid ${sc}40`,color:sc,borderRadius:7,padding:"3px 9px",cursor:"pointer",fontSize:11,fontWeight:700,minWidth:36}}>{st}</button>
                </div>
              );
            })}
          </div>
        </Card>
      ))}

      {/* مهمة عاجلة */}
      <Card style={{background:"rgba(231,76,60,0.05)",border:`1px solid ${C.red}33`}}>
        <ST c={C.red}>🔴 مهمة عاجلة قبل تحليل Q2</ST>
        <div style={{fontSize:12,color:C.text,lineHeight:1.8}}>
          يجب <b style={{color:C.yellow}}>إدخال مصاريف مارس الفعلية</b> في ملف الموازنات لإغلاق Q1 بشكل صحيح.
          بدون ذلك، لا يمكن معرفة الربح/الخسارة الحقيقي لمارس، ولا مقارنة Q1 الكاملة بالموازنة.
          <br/><span style={{color:C.muted}}>المسؤول: الإدارة المالية / عماد يونس</span>
        </div>
      </Card>
    </div>
  );
}

function FullBudget() {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <Card>
        <ST>💰 الموازنة الكاملة 2026 — فعلي Q1 + مخطط Q2-Q4</ST>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
            <thead><tr style={{color:C.muted,borderBottom:`1px solid ${C.border}`}}>
              {["الشهر","ربع","إيرادات موازنة","إيرادات فعلي","انحراف","ربح موازنة","ربح فعلي","الحالة"].map((h,i)=>(
                <th key={i} style={{padding:"6px 8px",textAlign:"center"}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {MONTHLY.map((m,i)=>{
                const qC = m.q==="Q1"?C.green:m.q==="Q2"?C.accent:m.q==="Q3"?C.yellow:C.purple;
                const hasRevA = m.revA!==null;
                const rv = hasRevA?varP(m.revA,m.revF):null;
                return (
                  <tr key={i} style={{borderBottom:`1px solid #080f1a`,background:m.current?"#0a1e35":i%2?"#040c17":"transparent"}}>
                    <td style={{padding:"7px 8px",fontWeight:700,color:m.current?C.yellow:C.text,textAlign:"center"}}>
                      {m.m}{m.current?" 📍":""}
                      {m.note&&<div style={{fontSize:8,color:C.yellow}}>{m.note}</div>}
                    </td>
                    <td style={{padding:"7px 8px",textAlign:"center"}}><span style={{color:qC,fontSize:10,fontWeight:700}}>{m.q}</span></td>
                    <td style={{padding:"7px 8px",textAlign:"center",color:C.muted}}>{fmt(m.revF)}</td>
                    <td style={{padding:"7px 8px",textAlign:"center",color:hasRevA?C.text:"#1e4060",fontWeight:hasRevA?700:400}}>{hasRevA?fmt(m.revA):"—"}</td>
                    <td style={{padding:"7px 8px",textAlign:"center",color:rv?varC(m.revA,m.revF):"#1e4060",fontWeight:700}}>
                      {rv?(parseFloat(rv)>=0?"+":"")+rv:"—"}
                    </td>
                    <td style={{padding:"7px 8px",textAlign:"center",color:m.profF>=0?C.green:C.red,fontWeight:700}}>
                      {(m.profF>=0?"+":"-")+fmt(Math.abs(m.profF))}
                    </td>
                    <td style={{padding:"7px 8px",textAlign:"center",fontWeight:m.profA!==null?700:400,
                      color:m.profA===null?"#1e4060":m.profA>=0?C.green:C.red}}>
                      {m.profA!==null?(m.profA>=0?"+":"-")+fmt(Math.abs(m.profA)):"—"}
                    </td>
                    <td style={{padding:"7px 8px",textAlign:"center",fontSize:12}}>
                      {m.done?"✅":m.note?"⏳":m.current?"🔄":"📅"}
                    </td>
                  </tr>
                );
              })}
              {/* Q Subtotals */}
              {[
                {l:"Q1 إجمالي",c:C.green,  revF:5182058,revA:Q1.revA, profF:Q1.profF,profA:"يناير+فبراير: "+fmtS(-359628)},
                {l:"Q2 مخطط", c:C.accent, revF:5943224,revA:null,    profF:484022,   profA:null},
                {l:"Q3 مخطط", c:C.yellow, revF:5747193,revA:null,    profF:571560,   profA:null},
                {l:"Q4 مخطط", c:C.purple, revF:5326305,revA:null,    profF:605700,   profA:null},
              ].map((q,i)=>(
                <tr key={`q${i}`} style={{borderTop:`2px solid ${q.c}33`,background:`${q.c}08`}}>
                  <td colSpan={2} style={{padding:"8px 10px",fontWeight:900,color:q.c,textAlign:"center"}}>{q.l}</td>
                  <td style={{padding:"8px 10px",textAlign:"center",color:C.muted,fontWeight:700}}>{fmt(q.revF)}</td>
                  <td style={{padding:"8px 10px",textAlign:"center",color:q.revA?C.text:"#1e4060",fontWeight:700}}>{q.revA?fmt(q.revA):"—"}</td>
                  <td style={{padding:"8px 10px",textAlign:"center",color:q.revA?varC(q.revA,q.revF):"#1e4060",fontWeight:700}}>
                    {q.revA?varP(q.revA,q.revF):"—"}
                  </td>
                  <td style={{padding:"8px 10px",textAlign:"center",color:q.profF>=0?C.green:C.red,fontWeight:900}}>
                    {(q.profF>=0?"+":"-")+fmt(Math.abs(q.profF))}
                  </td>
                  <td colSpan={2} style={{padding:"8px 10px",textAlign:"center",color:C.muted,fontSize:10}}>
                    {typeof q.profA==="string"?q.profA:q.profA!==null?fmtS(q.profA,true):"—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <ST>📈 تقييم الشركة — خارطة 2026-2028</ST>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
          {[
            {y:"2026",s:"30.2M",p:"5.4M",v10:"54M",v15:"81M"},
            {y:"2027",s:"45.2M",p:"8.1M",v10:"81M",v15:"122M"},
            {y:"2028",s:"67.8M",p:"12.2M",v10:"122M",v15:"183M"},
          ].map((v,i)=>(
            <div key={i} style={{background:"#040c17",borderRadius:10,padding:"12px 14px",border:`1px solid ${C.border}`}}>
              <div style={{fontSize:16,fontWeight:900,color:C.accent,marginBottom:6}}>{v.y}</div>
              <div style={{fontSize:11,color:C.muted}}>مبيعات: <b style={{color:C.text}}>{v.s}</b></div>
              <div style={{fontSize:11,color:C.muted}}>ربح: <b style={{color:C.green}}>{v.p}</b></div>
              <div style={{borderTop:`1px solid ${C.border}`,marginTop:7,paddingTop:7,fontSize:10,color:C.muted}}>
                <div>×10: <b style={{color:"#5a9fd4"}}>{v.v10}</b></div>
                <div>×15: <b style={{color:"#7ab8e8"}}>{v.v15}</b></div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function KPIs() {
  const kpis = [
    { n:"رواتب/مبيعات",    t:20.0, jan:21.16, feb:31.74, lower:true,
      note:"فبراير ارتفع بسبب انخفاض الإيرادات لا ارتفاع الرواتب" },
    { n:"COGS شرمبلس",     t:36.5, jan:41.0,  feb:41.0,  lower:true,
      note:"يناير: 459K/1,119K = 41% | فوق الهدف بمقدار 4.5%" },
    { n:"تسويق/مبيعات",    t:3.2,  jan:5.72,  feb:6.91,  lower:true,
      note:"يناير: 105K/1.84M | تجاوز الموازنة بـ 18K" },
    { n:"عمولات/مبيعات",   t:5.6,  jan:5.61,  feb:5.96,  lower:true,
      note:"قريب من الهدف — لكن فبراير بدأ يرتفع" },
  ];
  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <Card>
        <ST>🎯 مؤشرات الأداء — يناير وفبراير 2026 الفعلي</ST>
        {kpis.map((k,i)=>{
          const jOk = k.lower?k.jan<=k.t:k.jan>=k.t;
          const fOk = k.lower?k.feb<=k.t:k.feb>=k.t;
          return (
            <div key={i} style={{background:"#040c17",borderRadius:10,padding:"12px 16px",marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <span style={{fontSize:13,fontWeight:700,color:C.text}}>{k.n}</span>
                <span style={{fontSize:10,color:C.muted}}>هدف: <b style={{color:C.accent}}>{k.t}%</b></span>
              </div>
              <div style={{display:"flex",gap:8,marginBottom:6}}>
                {[{l:"يناير",v:k.jan,ok:jOk},{l:"فبراير",v:k.feb,ok:fOk},{l:"مارس",v:null,ok:null}].map((m,mi)=>(
                  <div key={mi} style={{flex:1,background:"#071018",borderRadius:8,padding:"8px 10px",textAlign:"center",
                    border:`1px solid ${m.v===null?C.border:m.ok?C.green+"44":C.red+"44"}`}}>
                    <div style={{fontSize:9,color:C.muted,marginBottom:3}}>{m.l}</div>
                    <div style={{fontSize:14,fontWeight:900,color:m.v===null?"#1e4060":m.ok?C.green:C.red}}>
                      {m.v!==null?m.v.toFixed(1)+"%":"—"}
                    </div>
                    {m.v!==null&&<div style={{fontSize:9}}>{m.ok?"✅":"❌"}</div>}
                  </div>
                ))}
              </div>
              <div style={{fontSize:10,color:C.muted}}>💡 {k.note}</div>
            </div>
          );
        })}
      </Card>

      <Card>
        <ST>⚡ نقطة التعادل BEP</ST>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
          {[
            {l:"يومي",            v:"50,000 ريال",   c:C.yellow},
            {l:"شهري",            v:"1,500,000 ريال", c:C.accent},
            {l:"كاتسو+لوبستر",   v:"8,000 ريال/يوم", c:C.purple},
          ].map((b,i)=>(
            <div key={i} style={{background:"#040c17",borderRadius:10,padding:"14px 16px",textAlign:"center"}}>
              <div style={{fontSize:10,color:C.muted,marginBottom:4}}>{b.l}</div>
              <div style={{fontSize:14,fontWeight:900,color:b.c}}>{b.v}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ══════ MAIN ══════
export default function App() {
  const [tab,setTab] = useState("overview");
  const tabs = [
    {id:"overview", label:"📊 Q1 الفعلي"},
    {id:"q2",       label:"🎯 خطة Q2", dot:true},
    {id:"budget",   label:"💰 الموازنة"},
    {id:"kpis",     label:"📈 المؤشرات"},
  ];
  return (
    <div style={{fontFamily:"'Cairo','Segoe UI',sans-serif",background:C.bg,minHeight:"100vh",color:C.text,direction:"rtl"}}>
      <div style={{background:"linear-gradient(160deg,#061422,#040c18)",borderBottom:`1px solid ${C.border}`,padding:"12px 20px 10px"}}>
        <div style={{fontSize:9,color:"#1e4060",letterSpacing:4,marginBottom:2}}>زواخر اليم — 16 أبريل 2026 | أرقام مصححة</div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
          <div>
            <h1 style={{margin:0,fontSize:18,fontWeight:900,color:"#fff"}}>🦐 زواخر اليم التجارية</h1>
            <div style={{color:C.muted,fontSize:10,marginTop:1}}>موازنة 2026 | Q1 فعلي مصحح | خطة Q2</div>
          </div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[
              {l:"إيرادات Q1",     v:fmt(Q1.revA),  c:varC(Q1.revA,Q1.revF)},
              {l:"خسارة ي+ف",      v:fmtS(-359628), c:C.red},
              {l:"مارس — ناقص",   v:"⏳ غير مكتمل",c:C.yellow},
              {l:"هدف Q2",         v:"5.94M",        c:C.accent},
            ].map((s,i)=>(
              <div key={i} style={{background:"rgba(8,20,36,0.9)",border:`1px solid ${C.border}`,borderRadius:8,padding:"4px 11px",textAlign:"center"}}>
                <div style={{fontSize:8,color:C.muted}}>{s.l}</div>
                <div style={{fontSize:13,fontWeight:900,color:s.c}}>{s.v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{padding:"9px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",gap:6,flexWrap:"wrap"}}>
        {tabs.map(t=><Tab key={t.id} label={t.label} active={tab===t.id} onClick={()=>setTab(t.id)} dot={t.dot&&tab!==t.id}/>)}
      </div>
      <div style={{padding:"12px 20px 28px"}}>
        {tab==="overview"&&<Overview/>}
        {tab==="q2"      &&<Q2View/>}
        {tab==="budget"  &&<FullBudget/>}
        {tab==="kpis"    &&<KPIs/>}
      </div>
      <div style={{textAlign:"center",color:"#0c1d2e",fontSize:9,paddingBottom:12}}>
        زواخر اليم — 16 أبريل 2026 | أرقام مصححة من الملف | اضغط الحالة لتغييرها
      </div>
    </div>
  );
}
