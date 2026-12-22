import './Kashrut.css';

// The kashrut supervisions, shown on the home page, the about and FAQ pages and the footer.
export const KASHRUT = ['בד"ץ העדה החרדית', 'הרב אפרתי'];
export const KASHRUT_TEXT = `בהשגחת ${KASHRUT.join(' ו')}`;

export const KashrutBadge = ({ className = '' }) => (
    <div className={`kashrut-badge ${className}`.trim()}>
        <span className="kashrut-seal" aria-hidden="true"><i className="pi pi-verified" /></span>
        <span className="kashrut-copy">
            <span className="kashrut-label">כשרות</span>
            <span className="kashrut-names">
                {KASHRUT.map((name, index) => (
                    <span key={name}>{index > 0 && <span className="kashrut-sep" aria-hidden="true"> · </span>}{name}</span>
                ))}
            </span>
        </span>
    </div>
);
