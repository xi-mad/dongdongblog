const Footer = () => {
    const currentYear = new Date().getFullYear();
    const startYear = 2023;
    const yearString =
        currentYear === startYear
            ? startYear.toString()
            : `${startYear}-${currentYear}`;

    return (
        <footer className="site-footer">
            <p>© {yearString} Dongdong's Blog</p>
            <p className="footer-note">记录技术、工作与生活里的长期思考。</p>
        </footer>
    );
};

export default Footer;
