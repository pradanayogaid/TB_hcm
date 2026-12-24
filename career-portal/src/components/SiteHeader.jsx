import markup from '../fragments/SiteHeader.html?raw';

export default function SiteHeader() {
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: markup }} />;
}
