import { ArrowLeft, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

export function PlaceholderPage({ title, eyebrow, description, illustration }: { title: string; eyebrow: string; description: string; illustration: string }) {
  return <section className="placeholder-page"><div className="placeholder-layout"><div className="placeholder-copy"><div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div><h1>{title}<em>.</em></h1><p>{description}</p></div><img className="placeholder-illustration" src={illustration} alt="" /></div><div className="placeholder-box"><span className="placeholder-icon"><Sparkles size={20} /></span><div><strong>Estamos preparando este cantinho.</strong><span>Os seus dados e escolhas continuarão guardados só neste dispositivo.</span></div></div><Link to="/" className="button-text"><ArrowLeft size={16} /> Voltar ao início</Link></section>
}
