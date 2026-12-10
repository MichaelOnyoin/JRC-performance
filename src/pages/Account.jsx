import{useState}from'react';
import{api}from'../api';
import ErrorNotification from'../components/ErrorNotification';


export default function Account(){
    const[currentPassword,setCurrentPassword]=useState(''),[newPassword,setNewPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[error,setError]=useState(''),[message,setMessage]=useState(''),[saving,setSaving]=useState(false);
    async function submit(event){
        event.preventDefault();setError('');setMessage('');
        if(newPassword!==confirmPassword){setError('The new passwords do not match.');return}
        if(currentPassword===newPassword){setError('Choose a new password different from your current password.');return}
        setSaving(true);
        try{
            const result=await api('/api/auth/change-password',{method:'POST',body:JSON.stringify({current_password:currentPassword,new_password:newPassword})});
            setMessage(result.message);setCurrentPassword('');setNewPassword('');setConfirmPassword('');
        }catch(e){setError(e.message)}finally{setSaving(false)}
    }
    return <section>
        <div className="pagehead"><div><h1>Account</h1><p>Update your sign-in password.</p></div></div>
        {error&&<div className="error">{error}</div>}
        <ErrorNotification message={error} onClose={()=>setError('')}/>
        {message&&<div className="notice">{message}</div>}
        <form className="panel account-password-form" onSubmit={submit}>
            <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)} required/></label>
            <label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={event=>setNewPassword(event.target.value)} required/></label>
            <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)} required/></label>
            <p>Use at least 8 characters for your new password.</p>
            <button type="submit" disabled={saving}>{saving?'Updating…':'Change password'}</button>
        </form>
    </section>
}
