import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

export default function StorefrontLayout({ children }) {
  return (
    <>
      <a className="skip-link" href="#MainContent">
        Skip to content
      </a>
      <Header />
      <main id="MainContent">{children}</main>
      <Footer />
    </>
  );
}
