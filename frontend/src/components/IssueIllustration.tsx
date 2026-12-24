import type { ApiReport } from '../lib/api'

const titles: Record<ApiReport['type'], string> = {
  pipe_leak: 'Burst water pipe', waterlogging: 'Flooded Karachi street', open_manhole: 'Open manhole hazard',
  drain_blockage: 'Blocked storm drain', water_shortage: 'Household water shortage',
}

export default function IssueIllustration({ type, area }: { type: ApiReport['type']; area: string }) {
  const scene = type === 'pipe_leak' ? <g>
    <path d="M42 253H680" stroke="#668078" strokeWidth="24" strokeLinecap="round"/><path d="M42 253H680" stroke="#c3d4c8" strokeWidth="15" strokeLinecap="round"/><path d="M290 239v28m-12-27v27m24-27v27" stroke="#718e83" strokeWidth="4"/>
    <path d="M418 249q-9-23 7-40t-1-31m18 72q-2-19 13-31" fill="none" stroke="#399fbd" strokeWidth="7" strokeLinecap="round"/><path d="M420 178c-12-17-8-27 0-35 9 11 13 21 0 35zm35 30c-9-13-6-21 0-27 7 8 10 16 0 27z" fill="#54bfd0"/>
    <path d="M360 292q48-25 95 0t95 0" fill="none" stroke="#55b6bd" strokeWidth="5" strokeLinecap="round"/><path d="M90 202h95v18H90z" fill="#d9a66d"/><path d="M185 211h30" stroke="#b37c49" strokeWidth="8"/>
    <circle cx="504" cy="280" r="4" fill="#fff"/><circle cx="530" cy="294" r="3" fill="#fff"/><circle cx="475" cy="294" r="3" fill="#fff"/>
  </g> : type === 'waterlogging' ? <g>
    <path d="M0 244h720v116H0z" fill="#879c94"/><path d="M0 248q85-23 170 0t170 0 170 0 210 0v112H0z" fill="#5baeb5"/>
    <path d="M54 92h112v155H54zM188 64h132v183H188zM342 105h104v142H342zM470 78h126v169H470z" fill="#d5e2d8" stroke="#8da99b" strokeWidth="4"/>
    <path d="M76 122h20v25H76zm38 0h20v25h-20zm95-22h23v27h-23zm43 0h23v27h-23zm-43 52h23v27h-23zm43 0h23v27h-23zm160-21h20v25h-20zm39 0h20v25h-20zm72-25h22v26h-22zm42 0h22v26h-22z" fill="#8eb5a6"/>
    <path d="M0 250q80-12 160 0t160 0 160 0 160 0 160 0" fill="none" stroke="#d6f1e7" strokeWidth="5"/>
    <path d="M235 215h160l-15-30H274z" fill="#e8a76d" stroke="#986b4d" strokeWidth="4"/><path d="M263 184v-17h102v17" fill="#f3c58e" stroke="#986b4d" strokeWidth="4"/><circle cx="274" cy="220" r="13" fill="#354f4d"/><circle cx="363" cy="220" r="13" fill="#354f4d"/><path d="M75 30l-9 23m49-23-9 23m49-23-9 23m405-23-9 23m49-23-9 23" stroke="#59a8b9" strokeWidth="5" strokeLinecap="round"/>
  </g> : type === 'open_manhole' ? <g>
    <path d="M0 244h720v116H0z" fill="#75877f"/><path d="M0 260h720" stroke="#d9d4bd" strokeWidth="5" strokeDasharray="30 22"/>
    <ellipse cx="350" cy="253" rx="118" ry="48" fill="#3d4c48"/><ellipse cx="350" cy="245" rx="96" ry="34" fill="#172d2c"/><ellipse cx="350" cy="238" rx="75" ry="22" fill="#0e1f20"/>
    <path d="M465 235l63-49 46 9-58 50z" fill="#a9b5aa" stroke="#627a70" strokeWidth="5"/><path d="M505 192l22-16 45 9-23 17z" fill="#d4ded3"/>
    <path d="M110 223l28-65 29 65z" fill="#e2a45e" stroke="#976c43" strokeWidth="4"/><path d="M126 196h25" stroke="#fff0d8" strokeWidth="8"/><path d="M575 225l26-61 28 61z" fill="#e2a45e" stroke="#976c43" strokeWidth="4"/><path d="M588 198h26" stroke="#fff0d8" strokeWidth="8"/>
    <path d="M250 290q42-13 84 0m30 0q42-13 84 0" fill="none" stroke="#75c1c0" strokeWidth="4" strokeLinecap="round"/>
  </g> : type === 'drain_blockage' ? <g>
    <path d="M0 227h720v133H0z" fill="#8da198"/><path d="M0 228h720" stroke="#d5dfd4" strokeWidth="13"/><path d="M75 243h570v74H75z" fill="#405c55"/>
    <path d="M95 252h530m-530 15h530m-530 15h530m-530 15h530" stroke="#b5c9bc" strokeWidth="7"/><path d="M125 235v91m50-91v91m50-91v91m50-91v91m50-91v91m50-91v91m50-91v91m50-91v91m50-91v91" stroke="#b5c9bc" strokeWidth="5"/>
    <path d="M270 214q-28-40 11-56 17 27 2 51 37-25 55 4-25 22-68 1zm73 2q-7-43 32-49 9 29-12 48 36-11 46 20-31 15-66-19z" fill="#bd9562" stroke="#8b704d" strokeWidth="3"/>
    <path d="M165 190q38-23 76 0m236-4q34-22 69 0" fill="none" stroke="#62b5bd" strokeWidth="6" strokeLinecap="round"/><path d="M320 340q44-21 88 0t88 0" fill="none" stroke="#bce4d9" strokeWidth="5"/>
  </g> : <g>
    <path d="M0 0h720v360H0z" fill="#e8e6d9"/><path d="M0 248h720v112H0z" fill="#d1d1bd"/>
    <path d="M70 50h580v190H70z" fill="#f5f2e7" stroke="#c4cdbf" strokeWidth="4"/><path d="M70 95h580m-580 48h580m-580 48h580M180 50v190m115-190v190m115-190v190m115-190v190" stroke="#d5dbce" strokeWidth="3"/>
    <path d="M365 105v65h75v19h-75v-21h-23v-19h23" fill="none" stroke="#687d74" strokeWidth="12" strokeLinejoin="round"/><path d="M437 182q0 23-14 23t-14-23q14-22 14-22z" fill="#53afc0"/>
    <path d="M270 225h180l-16 93H286z" fill="#b8c9bd" stroke="#718b7c" strokeWidth="5"/><path d="M286 272h148" stroke="#6eb3bd" strokeWidth="5" strokeDasharray="12 9"/><path d="M270 225h180" stroke="#718b7c" strokeWidth="8"/>
    <path d="M90 270l35-10m-25 30 42-12m395-2 34-10m-22 29 43-12" stroke="#b48b5d" strokeWidth="5" strokeLinecap="round"/>
  </g>
  const label = titles[type]
  return <svg className="issue-scene-art" viewBox="0 0 720 360" role="img" aria-label={`${label} illustration near ${area}`} preserveAspectRatio="xMidYMid slice">
    <rect width="720" height="360" fill="#e8f1e8"/>
    <circle cx="610" cy="55" r="28" fill="#e9c98f" opacity=".8"/>
    {scene}
    <path d="M0 330q120-15 240 0t240 0 240 0" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3"/>
  </svg>
}
