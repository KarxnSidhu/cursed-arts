// Palm facing the viewer. Bent fingers sit behind the diagonal thumb.
const signs=[
 'M12 27.6 L11 10 C10.8 5.6 16.3 5.1 16.9 9.6 L18.6 25.5 M18.4 29 L18.6 24.5 C18.9 20.6 24.4 20.7 25 24.6 L25.2 30.2',
 'M12 27.6 L6.6 10.8 C5.4 6.4 10.8 4.8 12.5 9 L19 24 Q19.8 26 20.6 24 L27 6.9 C28.7 2.3 34.2 4.4 32.8 8.9 L26.2 24.9',
 'M12 27.6 L13.1 10.5 C13.4 6.4 18.9 6.6 19.1 10.5 L19.1 24.1 M19.1 10.6 L19.2 8.2 C19.4 3.7 25.2 3.6 25.4 8.2 L26 25'
]
const creases=[
 'M13.5 20.6 L16 20.3 M20.7 26 L22.9 26.2',
 'M10.7 15.6 L13.1 14.7 M13.3 21.5 L15.8 20.5 M26.6 13 L29 13.8 M24.1 19.7 L26.8 20.5',
 'M14.6 12.9 L17.1 12.9 M21.1 11 L23.6 10.9'
]
const accents=[
 '<path d="M5.5 15C1 14 5 10 8 9M20 6C29 6 20 14 10 15.2"/><circle cx="23" cy="3.5" r="1" fill="currentColor" stroke="none"/>',
 '<path d="M19 8V4M16 10l-2-2M21.5 10l2-2"/>',
 '<path d="M10 23C-4 27 11 15 32 12 49 9 35 19 18 22M9 16C2 12 6 10 10 10M29 15C45 20 39 26 30 22"/><path fill="currentColor" stroke="none" d="M34 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
 '<path fill="currentColor" stroke="none" d="M0 18.8L38 15.9 32 17.2 48 16.7 14 20 18 18.8Z"/><path d="M33 13.5l9-.9M3 22l5-.5"/>'
]
export function handIcon(i){
 const sign=Math.min(i,2)
 return `<svg xmlns="http://www.w3.org/2000/svg" class="hand-sign" aria-hidden="true" viewBox="0 0 48 56" width="48" height="56" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
 <g stroke-width="1.85">
 <path d="${signs[sign]}"/>
 <path d="M25 29.6L25.4 26.7C25.9 22.7 31.5 23 31.6 27L31.4 33.7C31.1 37.8 25.9 37.6 25.3 34.4M31.6 29.3C32.5 26 37.2 26.8 37.6 30.3L37.9 34.7C38 38.6 32.1 38.9 31.4 34.4"/>
 <path d="M12 27.6L9.6 33Q8.4 36.2 10.3 39.9L14.2 46.1Q15.2 47.8 15 51.5M9.8 32.4Q10.9 29.9 15 29.6L24.5 29.7C28.9 30 26.3 35.2 21.8 35.2L18.6 35.5Q23 37.6 23.2 43.7M37.9 34.8Q38.1 40.6 33.5 45.6Q31.8 47.5 32.2 51.5"/>
 </g>
 <g stroke-width="1.15"><path d="${creases[sign]} M28 30l1.2.1 M34 32.5l1.4-.1 M21 30.2l-.3 2.3 M18.3 47.2Q22.5 48.6 27 47.4"/>${accents[i]}</g></svg>`
}
