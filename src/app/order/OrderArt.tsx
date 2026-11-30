// Map the embedded artwork to the exact brand palette in sRGB while preserving alpha.
function BrandPalette({id}:{id:string}) {
 return <defs><filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
 <feColorMatrix type="matrix" values="0 1 0 0 0  0 1 0 0 0  0 1 0 0 0  0 0 0 1 0"/>
 <feComponentTransfer>
 <feFuncR type="discrete" tableValues="0.9215686275 0.9215686275 0.9215686275 0.9215686275 0.9215686275 1 1 1 1 1"/>
 <feFuncG type="discrete" tableValues="0.137254902 0.137254902 0.137254902 0.137254902 0.137254902 0.8 0.8 0.8 0.8 1"/>
 <feFuncB type="discrete" tableValues="0.1529411765 0.1529411765 0.1529411765 0.1529411765 0.1529411765 0.937254902 0.937254902 0.937254902 0.937254902 1"/>
 </feComponentTransfer></filter></defs>;
}
export function PickupArt() {
 return <svg viewBox="0 0 480 350" aria-hidden="true" className="order-art"><BrandPalette id="pickup-brand-colors"/><g stroke="#eb2327" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="white">
 <path d="M53 110V14h374v96M42 0h396v14H42zM29 110h422v14H29zM29 124l25 20h371l26-20"/>
 <image filter="url(#pickup-brand-colors)" href="/order-wordmark.webp" x="81" y="22" width="318" height="80" preserveAspectRatio="xMidYMid meet"/>
 <path d="M51 134v194M427 134v194M51 161h22M51 196h22M51 232h22M51 268h22M51 303h22M406 161h21M406 196h21M406 232h21M406 268h21M406 303h21"/>
 <path fill="#ffccef" d="M74 145h220v175H74zM310 145h95v183h-95z"/><path d="M184 145v175M310 238h10v30h-10M40 329h400"/>
 <g strokeWidth="3"><path d="M108 190l28-28m-20 40l28-28M218 260l27-27m-20 40l27-27M350 191l22-22m-15 33l22-22"/></g>
 <g stroke="none" fill="#eb2327"><g className="shop-light light-one"><ellipse className="light-halo" fill="#ffccef" opacity=".35" cx="113" cy="134" rx="27" ry="11"/><path className="light-beam" fill="white" opacity=".7" d="M102 135l-15 43h52l-15-43z"/></g><g className="shop-light light-two"><ellipse className="light-halo" fill="#ffccef" opacity=".35" cx="240" cy="134" rx="27" ry="11"/><path className="light-beam" fill="white" opacity=".7" d="M229 135l-15 43h52l-15-43z"/></g><g className="shop-light light-three"><ellipse className="light-halo" fill="#ffccef" opacity=".35" cx="367" cy="134" rx="27" ry="11"/><path className="light-beam" fill="white" opacity=".7" d="M356 135l-15 43h52l-15-43z"/></g></g>
 <g fill="#ffccef" strokeWidth="3"><ellipse cx="113" cy="132" rx="15" ry="5"/><ellipse cx="240" cy="132" rx="15" ry="5"/><ellipse cx="367" cy="132" rx="15" ry="5"/></g>
 </g></svg>;
}
export function DeliveryArt() {
 return <div className="order-art delivery-art" aria-hidden="true"><div className="jeep-scene"><div className="jeep-road" /><div className="jeep-wind"><span /><span /><span /></div><svg className="delivery-jeep" viewBox="0 0 960 768" width={960} height={768}><BrandPalette id="delivery-brand-colors"/><image filter="url(#delivery-brand-colors)" href="/order-delivery-jeep-driving.webp" width="960" height="768"/></svg></div></div>;
}
