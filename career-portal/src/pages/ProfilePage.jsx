import markup from '../fragments/ProfilePage.html?raw';

export default function ProfilePage() {
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: markup }} />;
}
