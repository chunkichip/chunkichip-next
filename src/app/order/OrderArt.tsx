export function PickupArt() {
 return <svg viewBox="0 0 480 350" aria-hidden="true" className="order-art"><g stroke="#eb2327" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="white">
 <path d="M53 110V14h374v96M42 0h396v14H42zM29 110h422v14H29zM29 124l25 20h371l26-20"/>
 <image href="/order-wordmark.webp" x="81" y="22" width="318" height="80" preserveAspectRatio="xMidYMid meet"/>
 <path d="M51 134v194M427 134v194M51 161h22M51 196h22M51 232h22M51 268h22M51 303h22M406 161h21M406 196h21M406 232h21M406 268h21M406 303h21"/>
 <path fill="#ffccef" d="M74 145h220v175H74zM310 145h95v183h-95z"/><path d="M184 145v175M310 238h10v30h-10M40 329h400"/>
 <g strokeWidth="3"><path d="M108 190l28-28m-20 40l28-28M218 260l27-27m-20 40l27-27M350 191l22-22m-15 33l22-22"/></g>
 <g stroke="none" fill="#eb2327"><g className="shop-light light-one"><ellipse className="light-halo" fill="#ffccef" opacity=".35" cx="113" cy="134" rx="27" ry="11"/><path className="light-beam" fill="white" opacity=".7" d="M102 135l-15 43h52l-15-43z"/></g><g className="shop-light light-two"><ellipse className="light-halo" fill="#ffccef" opacity=".35" cx="240" cy="134" rx="27" ry="11"/><path className="light-beam" fill="white" opacity=".7" d="M229 135l-15 43h52l-15-43z"/></g><g className="shop-light light-three"><ellipse className="light-halo" fill="#ffccef" opacity=".35" cx="367" cy="134" rx="27" ry="11"/><path className="light-beam" fill="white" opacity=".7" d="M356 135l-15 43h52l-15-43z"/></g></g>
 <g fill="#ffccef" strokeWidth="3"><ellipse cx="113" cy="132" rx="15" ry="5"/><ellipse cx="240" cy="132" rx="15" ry="5"/><ellipse cx="367" cy="132" rx="15" ry="5"/></g>
 </g></svg>;
}
function Cookie({x,y,size=1}:{x:number;y:number;size?:number}) {
 return <g transform={`translate(${x} ${y}) rotate(13) scale(${size} ${size*.62})`} strokeWidth="3">
 <path fill="#ffccef" d="M-24-2c-4-7 1-14 8-16 3-8 12-10 18-6 8-4 16 0 18 7 8 2 11 10 7 16 3 8-2 15-9 16-4 8-12 10-19 6-8 3-15-1-16-8-7-1-11-8-7-15z"/>
 <g fill="#eb2327" stroke="none"><path d="M-15-10c-2-4 5-8 8-4 3 4-6 9-8 4zM4-15c1-4 9-2 8 2-1 5-10 3-8-2zM-4-3c1-6 10-5 10-1 0 5-12 8-10 1zM13 5c4-4 9 0 6 4-4 6-10 3-6-4zM-16 8c-3-4 4-7 7-3 3 4-5 8-7 3zM-2 13c1-5 9-4 8 0-1 6-11 6-8 0z"/></g>
 </g>;
}
export function DeliveryArt() {
 return <svg viewBox="0 0 480 350" aria-hidden="true" className="order-art"><g className="parachute-float" stroke="#eb2327" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" fill="white">
 {/* Suspension lines sit behind the box and terminate at its corners. */}
 <path d="M98 131l47 114M146 131l-1 114M334 131l1 104M382 131l-47 104" fill="none"/>
 <path fill="#ffccef" d="M97 132C96 68 157 18 239 18c81 0 144 50 144 114-18-16-34-16-49 0-18-17-37-17-56 0-25-18-50-18-76 0-20-17-39-17-57 0-16-16-32-16-48 0z"/>
 <path d="M239 18c-51 18-84 53-94 114M239 18c-24 24-36 65-37 114M239 18c23 24 37 65 39 114M239 18c51 18 83 53 95 114" fill="none"/>
 {/* Lid, tray, cookies, then front walls in back-to-front drawing order. */}
 <path d="M185 205l9-45 150 30-9 45z"/>
 <path d="M194 160l3-10 150 30-3 10" fill="#ffccef"/>
 <path fill="#ffccef" d="M145 245l40-40 150 30-40 45z"/>
 <Cookie x={211} y={224} size={.9}/><Cookie x={271} y={236} size={.9}/><Cookie x={184} y={245} size={.9}/><Cookie x={245} y={258} size={.9}/>
 <path d="M145 245l150 35v40l-150-35z"/>
 <path fill="#ffccef" d="M295 280l40-45v40l-40 45z"/>
 <Cookie x={220} y={282} size={.4}/>
 </g></svg>;
}
