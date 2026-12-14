import Image from 'next/image';

export default function VolkrynFooter() {
  return (
    <footer className="volkryn-credit" aria-label="Software provider" style={{padding:'20px 16px calc(120px + env(safe-area-inset-bottom, 0px))',flexShrink:0}}>
      <div style={{display:'inline-flex',flexDirection:'column',alignItems:'center',gap:8,background:'#fff',color:'#172333',border:'1px solid #d5dce5',borderRadius:12,padding:'12px 20px',boxShadow:'0 2px 12px rgba(0,0,0,.15)'}}>
        <span style={{fontSize:12,fontWeight:600,lineHeight:1.5,color:'#334155'}}>Brought to you by</span>
        <Image src="/volkryn-systems.webp" alt="Volkryn Systems" width={144} height={66} style={{objectFit:'contain',display:'block',maxWidth:'100%',height:'auto'}} />
      </div>
    </footer>
  );
}
