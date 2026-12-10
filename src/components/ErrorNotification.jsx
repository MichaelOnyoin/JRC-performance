export default function ErrorNotification({message,onClose}){
    if(!message)return null;
    return <div className="error-notification-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)onClose?.()}}>
        <section className="error-notification" role="alertdialog" aria-modal="true" aria-labelledby="error-notification-title">
            <button className="error-notification-close" type="button" aria-label="Close notification" onClick={onClose}>×</button>
            <div className="error-notification-icon" aria-hidden="true">!</div>
            <h2 id="error-notification-title">Unable to complete action</h2>
            <p>{message}</p>
            <button type="button" onClick={onClose}>Close</button>
        </section>
    </div>
}
