import markup from '../fragments/HomePage.html?raw';

export default function HomePage() {
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: markup }} />;
}
