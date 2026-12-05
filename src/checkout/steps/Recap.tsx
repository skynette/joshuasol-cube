import s from "../checkout.module.css";

export function Recap({ contact, onEdit }: { contact: Record<string, string>; onEdit: () => void }) {
  return (
    <div className={s.recap}>
      <p><strong>{contact.fullName}</strong> · {contact.email}<br />{contact.address1}, {contact.city} {contact.postcode}, {contact.country}</p>
      <button type="button" className={s.link} onClick={onEdit}>Edit details</button>
    </div>
  );
}
