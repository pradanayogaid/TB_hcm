import footerMarkup from '../fragments/SiteFooter.html?raw';
import dialogsMarkup from '../fragments/PortalDialogs.html?raw';

export default function PortalChrome() {
  return (
    <>
      <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: footerMarkup }} />
      <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: dialogsMarkup }} />
    </>
  );
}
