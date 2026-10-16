const Footer = () => {
    const currentYear = new Date().getFullYear();
    const startYear = 2023;
    const yearString =
        currentYear === startYear
            ? startYear.toString()
            : `${startYear}-${currentYear}`;

    return (
        <footer className="site-footer">
            <p>© {yearString} Dongdong’s Blog</p>
            <p className="footer-note">认真生活，慢慢记录，留住走过的时光。</p>
        </footer>
    );
};

export default Footer;
