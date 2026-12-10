import{useEffect,useState}from'react';
import{api}from'../api';
import ErrorNotification from'../components/ErrorNotification';

const teamOptions=[
    {label:'HLB Jim Roberts',value:'HLB JIM ROBERTS'},
    {label:'Jim Roberts Consulting',value:'JIM ROBERTS CONSULTING'}
];
const serviceLineOptions=['Unassigned','Internal Audit','Audit & Assurance','Consultancy Services','Finance & Admin','People & Culture','IT Services','Tax & Secretarial'];
const emptyForm={ name:'', email:'', team:'', service_line:''};

export default function Employees(){
    const[rows,setRows]=useState([]),[supervisors,setSupervisors]=useState([]),[managers,setManagers]=useState([]),[supervision,setSupervision]=useState([]),[draftSupervisor,setDraftSupervisor]=useState({}),[draftManager,setDraftManager]=useState({}),[form,setForm]=useState(emptyForm),[error,setError]=useState(''),[message,setMessage]=useState(''),[isAdmin,setIsAdmin]=useState(false),[role,setRole]=useState(''),[loading,setLoading]=useState(true),[savingSupervisor,setSavingSupervisor]=useState(null),[savingManager,setSavingManager]=useState(null),[deletingEmployee,setDeletingEmployee]=useState(null);
    async function load(){
        setLoading(true);
        try{
            const[user,employees]=await Promise.all([api('/api/auth/me'),api('/api/employees')]);
            setRole(user.role);setIsAdmin(user.role==='Admin');setRows(employees);
            if(user.role==='Admin'){
                const[users,links]=await Promise.all([api('/api/admin/users'),api('/api/admin/supervision')]);
                setSupervisors(users.filter(item=>item.is_active&&item.role==='Supervisor'));
                setManagers(users.filter(item=>item.is_active&&item.role==='Manager'));
                setSupervision(links);
                setDraftSupervisor(Object.fromEntries(links.map(item=>[item.employee_id,String(item.supervisor_user_id||'')])));
                setDraftManager(Object.fromEntries(links.map(item=>[item.employee_id,String(item.manager_user_id||'')])));
            }
        }catch(e){setError(e.message)}finally{setLoading(false)}
    }
    useEffect(()=>{load()},[]);
    async function add(event){
        event.preventDefault();setError('');setMessage('');
        try{
            await api('/api/employees',{method:'POST',body:JSON.stringify({...form,email:form.email||null})});
            setForm(emptyForm);setMessage('Employee added.');await load();
        }catch(e){setError(e.message)}
    }
    async function saveSupervisor(employee){
        setSavingSupervisor(employee.id);setError('');setMessage('');
        try{
            const result=await api(`/api/admin/employees/${employee.id}/supervisor`,{method:'PUT',body:JSON.stringify({supervisor_user_id:draftSupervisor[employee.id]?Number(draftSupervisor[employee.id]):null})});
            setSupervision(old=>old.map(item=>item.employee_id===employee.id?{...item,supervisor_user_id:result.supervisor_user_id,supervisor_name:result.supervisor_name||null}:item));
            setMessage(`Supervisor assignment saved for ${employee.name}.`);
        }catch(e){setError(e.message)}finally{setSavingSupervisor(null)}
    }
    async function saveManager(employee){
        setSavingManager(employee.id);setError('');setMessage('');
        try{
            const result=await api(`/api/admin/employees/${employee.id}/manager`,{method:'PUT',body:JSON.stringify({manager_user_id:draftManager[employee.id]?Number(draftManager[employee.id]):null})});
            setSupervision(old=>old.map(item=>item.employee_id===employee.id?{...item,manager_user_id:result.manager_user_id,manager_name:result.manager_name||null}:item));
            setMessage(`Manager assignment saved for ${employee.name}.`);
        }catch(e){setError(e.message)}finally{setSavingManager(null)}
    }
    async function removeEmployee(employee){
        if(!window.confirm(`Remove ${employee.name} from active employees? Their login will be removed, but all KPI assignments, entries, scores and proof documents will be preserved in the database.`))return;
        setDeletingEmployee(employee.id);setError('');setMessage('');
        try{await api(`/api/admin/employees/${employee.id}`,{method:'DELETE'});setRows(old=>old.filter(item=>item.id!==employee.id));setSupervision(old=>old.filter(item=>item.employee_id!==employee.id));setMessage(`${employee.name} was archived. Their KPI data remains unchanged.`)}
        catch(e){setError(e.message)}finally{setDeletingEmployee(null)}
    }
    return <section>
        <h1>Employees</h1>
        <p>Firm-wide employee master data.</p>
        {error&&<div className="error">{error}</div>}
        <ErrorNotification message={error} onClose={()=>setError('')}/>
        {message&&<div className="notice">{message}</div>}
        {(role==='Admin'||role==='Partner')&&
        <form className="panel formgrid" onSubmit={add}>
            <label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
            <label>Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
            <label>Team<select required value={form.team} onChange={e=>setForm({...form,team:e.target.value})}><option value="">Select team</option>{teamOptions.map(team=><option key={team.value} value={team.value}>{team.label}</option>)}</select></label>
            <label>Service line<select required value={form.service_line} onChange={e=>setForm({...form,service_line:e.target.value})}><option value="">Select service line</option>{serviceLineOptions.map(option=><option key={option} value={option}>{option}</option>)}</select></label>
            <button type="submit">Add employee</button>
        </form>}
        {isAdmin&&<div className="notice supervisor-assignment-hint">Approval flow: Employee → Supervisor → assigned Manager → assigned Partner. Managers’ own KPI entries go directly to their assigned Partner from the Users page.</div>}
        <div className="panel tablewrap">
            <table>
                <thead><tr><th>Name</th><th>Email</th><th>Company</th><th>Service line</th>{isAdmin&&<><th>Supervisor</th><th>Manager</th><th>Action</th></>}</tr></thead>
                <tbody>{loading?<tr><td colSpan={isAdmin?7:4}>Loading employees…</td></tr>:rows.map(employee=>{
                    const assigned=supervision.find(item=>item.employee_id===employee.id);
                    const isManagerEmployee=Boolean(employee.email&&managers.some(person=>person.email?.toLowerCase()===employee.email.toLowerCase()));
                    const isSupervisorEmployee=Boolean(employee.email&&supervisors.some(person=>person.email?.toLowerCase()===employee.email.toLowerCase()));
                    return <tr key={employee.id}>
                        <td>{employee.name}</td><td>{employee.email||'—'}</td><td>{employee.team}</td><td>{employee.service_line}</td>
                        {isAdmin&&<><td>{isManagerEmployee?<span className="muted">Manager’s own KPIs go to their Partner</span>:isSupervisorEmployee?<span className="muted">Supervisor’s own KPIs go to their Manager</span>:<div className="supervisor-assignment-control"><select aria-label={`Supervisor for ${employee.name}`} value={draftSupervisor[employee.id]??''} onChange={e=>setDraftSupervisor(old=>({...old,[employee.id]:e.target.value}))}><option value="">No supervisor assigned</option>{supervisors.map(person=><option key={person.id} value={person.id}>{person.full_name}</option>)}</select><button className="secondary" disabled={savingSupervisor===employee.id||String(draftSupervisor[employee.id]||'')===String(assigned?.supervisor_user_id||'')} onClick={()=>saveSupervisor(employee)}>{savingSupervisor===employee.id?'Saving…':'Save'}</button></div>}</td>
                        <td>{isManagerEmployee?<span className="muted">Assigned through their Partner mapping</span>:<div className="supervisor-assignment-control"><select aria-label={`Manager for ${employee.name}`} value={draftManager[employee.id]??''} onChange={e=>setDraftManager(old=>({...old,[employee.id]:e.target.value}))}><option value="">No manager assigned</option>{managers.map(person=><option key={person.id} value={person.id}>{person.full_name}</option>)}</select><button className="secondary" disabled={savingManager===employee.id||String(draftManager[employee.id]||'')===String(assigned?.manager_user_id||'')} onClick={()=>saveManager(employee)}>{savingManager===employee.id?'Saving…':'Save'}</button></div>}</td>
                        {isAdmin&&<td><button className="icon-delete" type="button" aria-label={`Archive employee ${employee.name}`} title={deletingEmployee===employee.id?'Archiving employee…':'Archive employee'} disabled={deletingEmployee===employee.id} onClick={()=>removeEmployee(employee)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3"/></svg></button></td>}
                        </>}
                    </tr>;
                })}{!loading&&!rows.length&&<tr><td colSpan={isAdmin?7:4}>No employees found.</td></tr>}</tbody>
            </table>
        </div>
    </section>
}
