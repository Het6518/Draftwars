import SubjectImage from './SubjectImage';
export default function Card({card,className=''}){return <article className={`draft-card ${className}`}><SubjectImage card={card}/><div className="card-caption"><small>{card.categoryId?.toUpperCase()||'FOOD'} COLLECTION</small><h3>{card.name}</h3><span>{card.price!=null?`ACQUIRED FOR ₹${card.price}`:'A little taste of victory.'}</span></div></article>}
