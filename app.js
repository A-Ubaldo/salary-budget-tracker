const KEY="salaryBudgetTracker_v1";
const $=id=>document.getElementById(id);
let state=load();
let deferredPrompt=null;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{cutoffs:[],activeId:null};}catch{return{cutoffs:[],activeId:null};}}
function save(){localStorage.setItem(KEY,JSON.stringify(state));render();}
function money(n){return new Intl.NumberFormat("en-PH",{style:"currency",currency:"PHP"}).format(Number(n)||0);}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function active(){return state.cutoffs.find(c=>c.id===state.activeId)||state.cutoffs[state.cutoffs.length-1]||null;}
function total(arr){return arr.reduce((s,x)=>s+Number(x.amount||0),0);}
function calc(c){let expenses=total(c.expenses),bills=total(c.allocations.filter(x=>x.type==="bill")),self=total(c.allocations.filter(x=>x.type==="self")),savings=total(c.allocations.filter(x=>x.type==="savings"));let available=Number(c.salary)+Number(c.carry||0)-expenses-bills-self-savings;return{expenses,bills,self,savings,available};}
function carriedForNew(){let p=active();return p?Math.max(0,calc(p).available):0;}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300);}
function empty(){return '<div class="empty">Nothing added yet.</div>';}
function recordHTML(item,kind){let date=item.date?new Date(item.date+"T12:00:00").toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"}):kind;return `<div class="record"><div class="record-name"><b>${esc(item.name)}</b><small>${esc(date)}</small></div><div class="record-right">${money(item.amount)}<button class="delete" data-kind="${kind}" data-id="${item.id}" aria-label="Delete">×</button></div></div>`;}
function render(){
 const c=active();const allSavings=state.cutoffs.reduce((s,x)=>s+total(x.allocations.filter(a=>a.type==="savings")),0);
 $("available").textContent=money(c?calc(c).available:0);
 $("salaryTotal").textContent=money(c?Number(c.salary)+Number(c.carry||0):0);
 $("savingsTotal").textContent=money(allSavings);$("savingsProgress").textContent=money(allSavings);
 $("spentTotal").textContent=money(c?calc(c).expenses+calc(c).bills+calc(c).self:0);
 $("cutoffList").innerHTML=state.cutoffs.length?state.cutoffs.slice().reverse().map(x=>{let t=calc(x);return `<div class="cutoff-card ${c&&c.id===x.id?"active":""}"><div class="cutoff-title"><b>${esc(x.label)}</b><small>${esc(x.date)}</small>${c&&c.id===x.id?'<span class="tag">CURRENT</span>':""}</div><div class="metric"><small>Salary + carry</small><span>${money(Number(x.salary)+Number(x.carry||0))}</span></div><div class="metric"><small>Saved</small><span>${money(t.savings)}</span></div><div class="metric"><small>Remaining</small><span>${money(t.available)}</span></div><button class="select-cutoff" data-select="${x.id}">View cutoff</button></div>`}).join(""):empty();
 $("expenseList").innerHTML=c?(c.expenses.length?c.expenses.slice().reverse().map(x=>recordHTML(x,"expense")).join(""):empty()):'<div class="empty">Add a salary cutoff to start tracking.</div>';
 for(const [type,id] of [["bill","billList"],["self","selfList"],["savings","savingList"]]){let arr=c?c.allocations.filter(x=>x.type===type):[];$(id).innerHTML=arr.length?arr.slice().reverse().map(x=>recordHTML(x,type)).join(""):empty();}
}
function openSalary(){ $("salaryLabel").value="";$("salaryAmount").value="";$("salaryDate").value=new Date().toISOString().slice(0,10);$("salaryDialog").showModal();}
$("addSalaryBtn").onclick=openSalary;$("closeDialog").onclick=()=>$("salaryDialog").close();$("cancelDialog").onclick=()=>$("salaryDialog").close();
$("salaryForm").addEventListener("submit",e=>{e.preventDefault();let salary=Number($("salaryAmount").value);if(!salary||salary<=0)return;let c={id:crypto.randomUUID(),label:$("salaryLabel").value.trim(),salary,date:$("salaryDate").value,carry:carriedForNew(),expenses:[],allocations:[]};state.cutoffs.push(c);state.activeId=c.id;$("salaryDialog").close();save();toast("Salary cutoff added. Previous balance carried over!");});
$("expenseForm").addEventListener("submit",e=>{e.preventDefault();let c=active();if(!c){toast("Add a salary cutoff first.");return;}let amount=Number($("expenseAmount").value);if(!amount||amount<=0)return;c.expenses.push({id:crypto.randomUUID(),name:$("expenseName").value.trim(),amount,date:$("expenseDate").value});e.target.reset();$("expenseDate").value=new Date().toISOString().slice(0,10);save();toast("Gasto added.");});
$("allocationForm").addEventListener("submit",e=>{e.preventDefault();let c=active();if(!c){toast("Add a salary cutoff first.");return;}let amount=Number($("allocationAmount").value);if(!amount||amount<=0)return;c.allocations.push({id:crypto.randomUUID(),type:$("allocationType").value,name:$("allocationName").value.trim(),amount});e.target.reset();save();toast("Allocation added.");});
$("allocationType").onchange=()=>{$("allocationName").placeholder=$("allocationType").value==="bill"?"e.g. Electricity":$("allocationType").value==="self"?"e.g. Personal allowance":"e.g. Emergency fund";};
document.addEventListener("click",e=>{let sel=e.target.closest("[data-select]");if(sel){state.activeId=sel.dataset.select;save();return;}let del=e.target.closest("[data-kind]");if(del){let c=active();if(!c)return;let k=del.dataset.kind,id=del.dataset.id;if(k==="expense")c.expenses=c.expenses.filter(x=>x.id!==id);else c.allocations=c.allocations.filter(x=>x.id!==id);save();toast("Entry deleted.");}});
$("expenseDate").value=new Date().toISOString().slice(0,10);
$("exportBtn").onclick=()=>{let blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="my-salary-budget-backup.json";a.click();URL.revokeObjectURL(a.href);};
$("resetBtn").onclick=()=>{if(confirm("Delete all salary, expense, bill, and savings records from this device? This cannot be undone.")){state={cutoffs:[],activeId:null};save();toast("All tracker data reset.");}};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("installBtn").hidden=false;});
$("installBtn").onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("installBtn").hidden=true;};
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
render();
