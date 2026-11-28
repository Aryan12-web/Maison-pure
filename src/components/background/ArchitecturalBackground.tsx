import "./architectural-background.css";

function ArchitecturalBackground() {
  return (
    <div className="architectural-background" aria-hidden="true">
      <div className="architectural-background__mist architectural-background__mist--left" />
      <div className="architectural-background__mist architectural-background__mist--right" />

      <svg
        className="architectural-background__drawing"
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <g className="architectural-background__pencil architectural-background__pencil--soft">
          <path d="M70 936V405A300 300 0 0 1 670 405V936" />
          <path d="M92 936V411A278 278 0 0 1 648 411V936" />
          <path d="M369 107V936M92 407H648M92 645H648" />
          <path d="M942 936V328A236 236 0 0 1 1414 328V936" />
          <path d="M964 936V332A214 214 0 0 1 1392 332V936" />
          <path d="M1178 116V936M964 550H1392M964 744H1392" />
          <path d="M0 873C326 838 572 858 829 876S1300 907 1600 860" />
          <path d="M0 890C330 855 578 875 829 893S1304 924 1600 877" />
        </g>

        <g className="architectural-background__pencil architectural-background__pencil--fine">
          <path d="M136 936V430A234 234 0 0 1 604 430V936" />
          <path d="M151 936V435A219 219 0 0 1 589 435V936" />
          <path d="M1020 936V350A158 158 0 0 1 1336 350V936" />
          <path d="M1038 936V355A140 140 0 0 1 1318 355V936" />
          <path d="M196 510H540M1080 611H1274" />

          {/* A quiet console and chair study, kept behind the page content. */}
          <path d="M690 718H1014M718 718V794M986 718V794M696 794H1008" />
          <path d="M1110 676C1110 650 1132 630 1160 630H1193C1220 630 1242 651 1242 678V743H1110Z" />
          <path d="M1120 744L1104 814M1232 744L1248 814M1110 714H1242M1159 630V610" />
          <path d="M42 936H1558M82 953H1518" />
        </g>
      </svg>

      <div className="architectural-background__grain" />
    </div>
  );
}

export default ArchitecturalBackground;
