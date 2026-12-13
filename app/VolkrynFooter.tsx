import Image from 'next/image';

export default function VolkrynFooter() {
  return (
    <footer className="volkryn-credit" aria-label="Software provider">
      <span>Brought to you by</span>
      <Image src="/volkryn-systems.webp" alt="Volkryn Systems" width={120} height={55} style={{objectFit:'contain',borderRadius:4,background:'#fff',padding:4}} />
    </footer>
  );
}
