export function PickupArt() {
 return <svg viewBox="0 0 480 350" aria-hidden="true" className="order-art"><g stroke="#eb2327" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="white">
 <path d="M53 110V14h374v96M42 0h396v14H42zM29 110h422v14H29zM29 124l25 20h371l26-20"/>
 <image href="/order-wordmark.webp" x="81" y="22" width="318" height="80" preserveAspectRatio="xMidYMid meet"/>
 <path d="M51 134v194M427 134v194M51 161h22M51 196h22M51 232h22M51 268h22M51 303h22M406 161h21M406 196h21M406 232h21M406 268h21M406 303h21"/>
 <path fill="#ffccef" d="M74 145h220v175H74zM310 145h95v183h-95z"/><path d="M184 145v175M310 238h10v30h-10M40 329h400"/>
 <g strokeWidth="3"><path d="M108 190l28-28m-20 40l28-28M218 260l27-27m-20 40l27-27M350 191l22-22m-15 33l22-22"/></g>
 <g fill="#ffccef" strokeWidth="3"><ellipse className="shop-light light-one" cx="113" cy="132" rx="13" ry="4"/><ellipse className="shop-light light-two" cx="240" cy="132" rx="13" ry="4"/><ellipse className="shop-light light-three" cx="367" cy="132" rx="13" ry="4"/></g>
 </g></svg>;
}
function Cookie({x,y,size=65}:{x:number;y:number;size?:number}) {return <image href="/icon.png" x={x} y={y} width={size} height={size}/>;}
export function DeliveryArt() {
 return <svg viewBox="0 0 480 350" aria-hidden="true" className="order-art"><g className="parachute-float" stroke="#eb2327" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" fill="white">
 <path fill="#ffccef" d="M97 132C96 68 157 18 239 18c81 0 144 50 144 114-18-16-34-16-49 0-18-17-37-17-56 0-25-18-50-18-76 0-20-17-39-17-57 0-16-16-32-16-48 0z"/>
 <path d="M239 18c-51 18-84 53-94 114M239 18c-24 24-36 65-37 114M239 18c23 24 37 65 39 114M239 18c51 18 83 53 95 114" fill="none"/>
 <path d="M99 133l82 130m-35-131l35 131m21-131l-21 131m97-131l24 110m32-110l-32 110m80-110l-80 110" fill="none"/>
 <path d="M164 234l28-54 130 23-20 49M192 180l-5-13 140 24-5 12"/>
 <path fill="#ffccef" d="M153 267l28-48 130 23-25 58z"/>
 <Cookie x={180} y={218} size={53}/><Cookie x={230} y={226} size={53}/><Cookie x={160} y={245} size={53}/><Cookie x={214} y={255} size={53}/>
 <path d="M153 267l133 33v37l-136-29zM286 300l25-58v41l-25 54"/><Cookie x={203} y={284} size={35}/>
 </g></svg>;
}
