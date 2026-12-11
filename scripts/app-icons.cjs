'use strict';
// Generate original Qrossword app icons, no image libraries or network dependencies.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
function crc32(buf){let c=0xffffffff;for(const x of buf){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([len,name,data,crc])}
function pixel(x,y){const bg=[16,17,20],orange=[255,147,76],white=[245,243,238];const dx=x-.48,dy=y-.46,r=Math.hypot(dx,dy);if(r>=.185&&r<=.255)return orange;if(x>.51&&x<.72&&y>.48&&y<.72&&Math.abs(x-y-.015)<.041)return orange;if(x>.39&&x<.45&&y>.39&&y<.45||x>.47&&x<.53&&y>.39&&y<.45||x>.47&&x<.53&&y>.47&&y<.53)return white;return bg}
function png(n){const raw=Buffer.alloc((1+n*3)*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const rgb=[0,0,0];for(const a of [.25,.75])for(const b of [.25,.75]){const p=pixel((x+a)/n,(y+b)/n);for(let c=0;c<3;c++)rgb[c]+=p[c]}const i=y*(1+n*3)+1+x*3;for(let c=0;c<3;c++)raw[i+c]=Math.round(rgb[c]/4)}const head=Buffer.alloc(13);head.writeUInt32BE(n,0);head.writeUInt32BE(n,4);head[8]=8;head[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
if(require.main===module){const dest=process.argv[2]||'icons';fs.mkdirSync(dest,{recursive:true});for(const n of [192,512])fs.writeFileSync(path.join(dest,'icon-'+n+'.png'),png(n))}
module.exports={png};
