// Fixed version 8-L QR (49 modules, byte mode, 194 data codewords, mask 0).
export function assemblyQrMatrix(value:string):boolean[][]{
 const size=49,bytes=new TextEncoder().encode(value);
 if(bytes.length>192)throw new Error('Assembly link is too long for the QR code.');
 const bits:number[]=[];
 const put=(n:number,count:number)=>{for(let i=count-1;i>=0;i--)bits.push((n>>>i)&1);};
 put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));
 put(0,Math.min(4,194*8-bits.length));while(bits.length%8)bits.push(0);
 const data:number[]=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
 for(let i=0;data.length<194;i++)data.push(i%2?0x11:0xec);
 const mul=(x:number,y:number)=>{let z=0;for(let i=7;i>=0;i--)z=((z<<1)^((z>>>7)*0x11d))^(((y>>>i)&1)*x);return z;};
 const divisor=Array<number>(24).fill(0);divisor[23]=1;
 let root=1;for(let i=0;i<24;i++){for(let j=0;j<24;j++){divisor[j]=mul(divisor[j],root);if(j<23)divisor[j]^=divisor[j+1];}root=mul(root,2);}
 const blocks=[data.slice(0,97),data.slice(97)];
 const ecc=blocks.map(block=>{const r=Array<number>(24).fill(0);for(const b of block){const factor=b^r.shift()!;r.push(0);for(let i=0;i<24;i++)r[i]^=mul(divisor[i],factor);}return r;});
 const stream:number[]=[];for(let i=0;i<97;i++)for(const b of blocks)stream.push(b[i]);for(let i=0;i<24;i++)for(const b of ecc)stream.push(b[i]);
 const grid=Array.from({length:size},()=>Array<boolean>(size).fill(false));
 const reserved=Array.from({length:size},()=>Array<boolean>(size).fill(false));
 const set=(x:number,y:number,dark:boolean)=>{if(x>=0&&y>=0&&x<size&&y<size){grid[y][x]=dark;reserved[y][x]=true;}};
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
 for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}
 for(const x of [6,24,42])for(const y of [6,24,42]){if((x===6&&(y===6||y===42))||(x===42&&y===6))continue;for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)set(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
 const format=0x77c4,bit=(n:number,i:number)=>((n>>>i)&1)!==0;
 for(let i=0;i<=5;i++)set(8,i,bit(format,i));set(8,7,bit(format,6));set(8,8,bit(format,7));set(7,8,bit(format,8));for(let i=9;i<15;i++)set(14-i,8,bit(format,i));
 for(let i=0;i<8;i++)set(size-1-i,8,bit(format,i));for(let i=8;i<15;i++)set(8,size-15+i,bit(format,i));set(8,size-8,true);
 let rem=8;for(let i=0;i<12;i++)rem=(rem<<1)^((rem>>>11)*0x1f25);const version=(8<<12)|rem;
 for(let i=0;i<18;i++){const a=size-11+i%3,b=Math.floor(i/3);set(a,b,bit(version,i));set(b,a,bit(version,i));}
 let index=0;
 for(let right=size-1;right>0;right-=2){if(right===6)right=5;for(let vert=0;vert<size;vert++){const y=((right+1)&2)===0?size-1-vert:vert;for(let j=0;j<2;j++){const x=right-j;if(reserved[y][x])continue;const dark=index<stream.length*8&&bit(stream[index>>>3],7-(index&7));grid[y][x]=dark!==((x+y)%2===0);index++;}}}
 if(index!==stream.length*8)throw new Error('Invalid QR matrix.');return grid;
}
