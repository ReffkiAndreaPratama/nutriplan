import{c as u,j as e,aa as o}from"./index-nhoN9Bu7.js";import{L as d}from"./label-DIcly2Hw.js";/**
 * @license lucide-react v0.441.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const m=u("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]);function b({value:s,onChange:t,options:l,label:r,placeholder:a,className:i,disabled:c}){return e.jsxs("div",{className:o("space-y-1.5",i),children:[r?e.jsx(d,{children:r}):null,e.jsxs("div",{className:"relative",children:[e.jsxs("select",{value:s,onChange:n=>t(n.target.value),disabled:c,className:o("h-10 w-full appearance-none rounded-lg border border-input bg-background px-3 pr-10 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",!s&&"text-muted-foreground"),children:[a?e.jsx("option",{value:"",disabled:!0,children:a}):null,l.map(n=>e.jsx("option",{value:n.value,children:n.label},n.value))]}),e.jsx(m,{className:"pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"})]})]})}export{b as S};
