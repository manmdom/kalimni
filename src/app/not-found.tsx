import { BASE } from './base';
import NotFoundScreen from '../components/kalimni/screens/NotFoundScreen';
import './screens-d.css';

// GitHub Pages serves this file for any unknown path (it becomes /404.html), so the page has
// to stand on its own: the brand mark, the message, and one way back to the app.
export const metadata = { title: 'ما لقيناش الصفحة | كَلِّمْني', robots: { index: false } };

export default function NotFound() {
  return <main dir="rtl"><NotFoundScreen/><p style={{textAlign:'center'}}><a href={BASE+'/'}>ارجع للرئيسية</a></p></main>;

}
