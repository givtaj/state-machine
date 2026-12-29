// Original two- and three-colour prints. All paths are in the same 300 × 208 frame.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const paper = color => `<rect width="300" height="208" fill="${color}"/>`
const tick = (i, n) => `<path transform="rotate(${(i / n - .5) * 112})" d="M0 -108v${i % 5 ? 7 : 16}"/>`

const prints = {
  turing: `${paper('#e9dbbc')}
    <circle cx="150" cy="106" r="85" fill="#993526"/>
    <g fill="#282b24" stroke="#282b24" stroke-width="2">
      ${repeat(6, i => `<circle cx="150" cy="106" r="${i * 3 + 62}" fill="none" stroke="#f8efd2" stroke-width="1"/>`)}
      <g transform="rotate(-13 150 106)">
        <path d="M-25 79h350v68H-25Z" fill="#50271d"/>
        <path d="M-25 72h350v65H-25Z" fill="#fff9e6"/>
        ${repeat(7, i => `<path d="M${i*52-6} 72v65" stroke-width="1"/>`)}
        <g stroke="none" font-family="Georgia,serif" font-size="52" text-anchor="middle">
          <text x="20" y="119">0</text><text x="124" y="119">1</text><text x="228" y="119">0</text>
        </g>
      </g>
      <g transform="rotate(31 171 94)">
        <path d="M160-90h22V66l-11 30-11-30Z" fill="#ffc756"/>
        <path d="M174-90h8V66h-8Z"/><path d="M160 66h22l-11 30Z" fill="#f3e7c6"/><path d="M168 86h6l-3 10Z"/>
      </g>
    </g>`,
  growing: `${paper('#074446')}
    <g transform="translate(145 155)">
      ${repeat(17, i => `<path d="M-1 0-5-228H5L1 0Z" fill="#2c6961" transform="rotate(${i*11-88})"/>`)}
      <circle r="88" fill="#e1af55"/><circle r="81" fill="none" stroke="#074446" stroke-width="2"/>
    </g>
    <path d="M-5 142 300 67v147H0" fill="#0b3537"/>
    <g fill="#f8eaca" transform="skewY(-14)">
      ${[0,1,2].map((n,i)=>`<g transform="translate(${[34,104,197][i]} 172)">
        ${repeat(n+1, j=>`<path d="M${j*21} 0v-${33+i*25}h14V0Z"/>`)}
      </g>`).join('')}
      <path d="M0 181H300v7H0Zm0 13H300v2H0Z"/>
    </g>`,
  post: `${paper('#f6c552')}
    <path d="M301-6 69 210H300Z" fill="#b63720"/>
    <path d="M-9 198 309 124" stroke="#162d36" stroke-width="70"/>
    <g transform="rotate(-13 150 164)" fill="#f9edc9">
      ${repeat(6,i => `<rect x="${i*52-3}" y="138" width="48" height="46"/>`)}
      ${repeat(3,i => `<path d="M${i*52+22} 146v31" stroke="#182c32" stroke-width="8"/>`)}
      <path d="M177 146v31" stroke="#bd311e" stroke-width="8"/>
    </g>
    <g transform="translate(142 68) rotate(-13)" stroke="#192e32" stroke-width="5">
      <path d="M-13 22Q-8 9-19-9A32 32 0 1 1 35-9Q26 10 32 22" fill="#be3925"/>
      <path d="M-35 22h90l8 24H-44Z" fill="#f6e8c2"/><path d="M-39 49H60" stroke-width="9"/>
      <path d="M-11-25a19 19 0 0 1 13-21" fill="none" stroke="#ffdf91"/>
    </g>`,
  shannon: `${paper('#143e71')}
    <g stroke="#aac4dc" stroke-width=".8" opacity=".32">
      ${repeat(15,i => `<path d="M${10+i*20} 0v208M0 ${4+i*20}h300"/>`)}
    </g>
    <g fill="none" stroke="#eff9ef" stroke-width="3">
      <path d="M-10 57h56m26 0h48V28h66v29h53v48h75M-10 156H51v26h188v-39h66"/>
      <circle cx="46" cy="57" r="5"/><circle cx="75" cy="57" r="5"/>
      <path d="m46 57 29-20M111 99V79a39 39 0 0 1 78 0v20" stroke-width="8"/>
      <rect x="92" y="92" width="116" height="73" rx="3" fill="#133b65"/>
      <circle cx="239" cy="57" r="6" fill="#ffce72"/>
      ${repeat(4,i => `<rect x="${101+i*25}" y="108" width="21" height="41" rx="2" fill="${i===2?'#ffcd68':'#faf3d8'}" stroke-width="1"/>`)}
    </g>
    <g fill="#143e71" text-anchor="middle" font-family="DM" font-weight="800" font-size="18">
      ${[...'ABCD'].map((l,i)=>`<text x="${111+i*25}" y="135">${l}</text>`).join('')}
    </g>`,
  neurons: `${paper('#112b28')}
    <g stroke="#467761" stroke-width=".8" fill="none">
      ${repeat(7,i => `<circle cx="150" cy="104" r="${24+i*24}"/>`)}
      <path d="M0 104H300M150 0V208M0 0 300 208M0 208 300 0"/>
    </g>
    <g fill="none" stroke="#94e9ac" stroke-width="2">
      <path d="M0 46H67Q99 46 112 86L126 104M0 162H67Q99 162 112 122L126 104M113 72 135 51V24m0 27 23-19M113 136l22 21v27m0-27 17 10"/>
      <circle cx="119" cy="104" r="17" fill="#1e483c"/>
      <path d="M135 104h47l9-16 12 37 15-91 14 129 12-59h56" stroke-width="4" stroke-linejoin="round"/>
    </g>
    <g fill="#f6bd68"><circle cx="119" cy="104" r="8"/><circle cx="55" cy="46" r="6"/><circle cx="55" cy="162" r="6"/></g>`,
  kleene: `${paper('#e9dcba')}
    ${repeat(9,i=>`<g transform="translate(${i*40-15} 0)"><path d="M0 0h16l-9 9H-9Z" fill="#a83426"/><path d="M20 0h16l-9 9H11Z" fill="#283d57"/></g>`)}
    <g fill="#183752">
      <circle cx="49" cy="45" r="8"/><circle cx="251" cy="45" r="8"/>
      ${repeat(3,i => `<rect x="${75+i*54}" y="39" width="42" height="12" rx="5"/>`)}
      <path d="M33 151h231v21H33zM50 172h21v8H50zm171 0h25v8h-25z"/>
      <path d="M99 151v-45h37v45M187 151v-24h15v24" fill="#b93824"/>
      <g transform="rotate(-9 115 108)">
        <rect x="53" y="100" width="188" height="12"/><path d="M192 100V80h13v20ZM162 84q0-24 13-24h47q12 0 12 24Z"/>
      </g>
      <circle cx="116" cy="109" r="14" stroke="#f7eacd" stroke-width="4"/>
      <path d="M66 110v29m-7 0h14v12H59Z"/>
    </g>`,
  huffman: `${paper('#fac746')}
    <path d="M-20 177 103 54h120l-47 159H-20Z" fill="#c86425"/>
    <g fill="#113b3a">
      <rect x="61" y="26" width="178" height="153" rx="27"/>
      <rect x="77" y="160" width="25" height="32" rx="5"/><rect x="198" y="160" width="25" height="32" rx="5"/>
      <path d="M61 79H45v29h16m178-29h16v29h-16"/>
    </g>
    <rect x="85" y="36" width="130" height="29" rx="2" fill="#ffdb6a"/>
    <text x="150" y="57" font-family="DM" font-size="20" font-weight="900" letter-spacing="3" text-anchor="middle" fill="#143732">STOP</text>
    <g fill="#e7edcc">
      <path d="M71 75H146V125H71ZM154 75H229V125H154Z"/>
      <circle cx="89" cy="152" r="11"/><circle cx="211" cy="152" r="11"/>
    </g>
    <path stroke="#97c4ac" stroke-width="11" d="M77 119l36-38m-19 38 36-38m35 38 36-38"/>
    <path stroke="#e9b55b" stroke-width="3" d="M118 146h64m-64 7h64m-64 7h64"/>`,
  mealy: `${paper('#762440')}
    <g stroke="#be5d73" stroke-width="1">${repeat(20,i=>`<path d="M${i*24-200} 208l152-208"/>`)}</g>
    <g transform="rotate(-15 150 110)">
      <path d="M37 68h226v37a12 12 0 0 0 0 24v37H37v-37a12 12 0 0 0 0-24Z" fill="#ffd7c7"/>
      <g stroke="#77233b" fill="none" stroke-width="2">
        <path d="M58 77h184v80H58Z"/><path d="M191 68v98" stroke-dasharray="4 4"/>
        <path d="M78 94h91m-91 47h91"/><circle cx="217" cy="117" r="15"/>
      </g>
      <text x="123" y="127" font-family="Georgia,serif" font-size="31" font-weight="700" fill="#72213b" text-anchor="middle">FARE</text>
    </g>
    <g fill="#ffc45c" stroke="#622138" stroke-width="3">
      <circle cx="75" cy="59" r="31"/><circle cx="111" cy="47" r="31"/>
      <circle cx="111" cy="47" r="24" stroke-width="1.5"/>
    </g><text x="111" y="58" font-family="Georgia" font-size="38" font-weight="700" text-anchor="middle" fill="#72213b">1</text>`,
  moore: `${paper('#c7ddcf')}
    <path d="M31 38h238v140H31Z" fill="#839e8e"/>
    <rect x="25" y="29" width="250" height="142" rx="15" fill="#223f39"/>
    <rect x="36" y="40" width="228" height="118" rx="8" fill="#faf2d8"/>
    <g transform="translate(150 145)" stroke="#32392e" fill="none">
      <path d="M-94-48A106 106 0 0 1 94-48" stroke-width="1.5"/>
      <g transform="scale(.85)" stroke-width="2">${repeat(31,i=>tick(i,30))}</g>
      <path d="M-6 0 51-77 5 1Z" fill="#db3825" stroke="none"/>
      <circle r="14" fill="#162f2e"/><circle r="6" fill="#eadcba"/>
    </g>
    <g stroke="#b9bb9e" stroke-width="2"><path d="M46 51h9m190 0h9M46 146h9m190 0h9"/></g>`,
  'rabin-scott': `${paper('#e9e9df')}
    <path d="M-5 104H115L261 22M115 104l146 82" stroke="#20201f" stroke-width="14" fill="none"/>
    <circle cx="122" cy="104" r="45" fill="#20201f"/>
    <circle cx="122" cy="104" r="22" fill="#e9e9df"/>
    <circle cx="241" cy="33" r="68" fill="#e5341e"/>
    <circle cx="241" cy="175" r="68" fill="#1c41a5"/>
    <circle cx="241" cy="175" r="47" fill="none" stroke="#eaeae1" stroke-width="6"/>`,
}

export const print = key => `<svg class="print" viewBox="0 0 300 208" aria-hidden="true">${prints[key]}</svg>`
