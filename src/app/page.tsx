import Catalog from "@/components/Catalog";
import { Camera, Chat, Clock, Heart, Paw, Pin, Seal } from "@/components/icons";
import { SITE, waLink } from "@/lib/config";

const HELLO = "¡Hola Gabi! Te escribo desde tu página, quería hacer un pedido.";
const MESA = "¡Hola Gabi! Quería consultarte por una mesa dulce. Es para (tipo de evento), el (fecha), para (cantidad) personas.";

function HeartRule() {
  return (
    <span className="heart-rule" aria-hidden="true">
      <Heart />
    </span>
  );
}

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <a className="brand" href="#inicio" aria-label={SITE.name}>
            <img src="/logo.webp" alt="" width={42} height={42} />
            <span>Gabi Rios</span>
          </a>
          <nav className="site-nav" aria-label="Secciones">
            <a href="#productos">Productos</a>
            <a href="#mesas-dulces">Mesas dulces</a>
            <a href="#como-pedir">Cómo pedir</a>
            <a href="#contacto">Contacto</a>
          </nav>
          <a className="btn outline header-cta" href={waLink(HELLO)} target="_blank" rel="noopener noreferrer">
            Pedidos
          </a>
        </div>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="wrap">
            <div className="hero-copy">
              <h1>
                Tortas hechas <em>con amor</em> para tus días especiales
              </h1>
              <p className="lead">
                {SITE.tagline}. Tortas de cumpleaños, mesas dulces, chocotortas, tartas, postres y desayunos hechos a mano en San Nicolás.
              </p>
              <div className="ctas">
                <a className="btn" href="#productos">
                  Ver productos
                </a>
                <a className="btn outline" href={waLink(HELLO)} target="_blank" rel="noopener noreferrer">
                  <Chat /> Hacer un pedido
                </a>
              </div>
              <div className="trust">
                <Seal /> Elaboración habilitada por Bromatología de San Nicolás
              </div>
            </div>
            <div className="hero-logo">
              <img src="/logo.webp" alt={`Logo de ${SITE.name}`} width={640} height={640} fetchPriority="high" />
            </div>
          </div>
        </section>

        <Catalog />

        <section className="section mesas" id="mesas-dulces">
          <div className="wrap mesas-grid">
            <div>
              <span className="eyebrow">Para tus eventos</span>
              <h2>Mesas dulces</h2>
              <p className="mesas-lead">
                Armo la mesa dulce completa para cumpleaños, primer añito, bautismos, comuniones, casamientos y eventos de empresa: torta
                principal y todo lo que la acompaña, con la temática y los colores de tu fiesta.
              </p>
              <a className="btn" href={waLink(MESA)} target="_blank" rel="noopener noreferrer">
                <Chat /> Cotizar mi mesa dulce
              </a>
            </div>
            <ul className="mesas-list">
              <li>
                <strong>Torta principal</strong>
                <span>Decorada a tu gusto, de uno o más pisos.</span>
              </li>
              <li>
                <strong>Dulces para acompañar</strong>
                <span>Cupcakes, alfajores, cookies, shots, mini tartas, brownies y más.</span>
              </li>
              <li>
                <strong>A medida</strong>
                <span>Según la cantidad de invitados, la temática y tu presupuesto.</span>
              </li>
            </ul>
          </div>
        </section>

        <section className="section alt" id="como-pedir">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Encargos</span>
                <h2>Cómo pedir</h2>
                <p>Todo es por encargo y a medida, para que llegue fresco a tu mesa.</p>
              </div>
            </div>
            <ol className="steps">
              <li>
                <h3>Elegí</h3>
                <p>Mirá los productos o traé tu idea: temática, colores, sabores.</p>
              </li>
              <li>
                <h3>Escribime</h3>
                <p>Consultame por WhatsApp con la fecha y la cantidad de personas.</p>
              </li>
              <li>
                <h3>Reservá</h3>
                <p>Confirmamos el diseño y el precio, y reservás tu fecha con una seña.</p>
              </li>
              <li>
                <h3>Disfrutá</h3>
                <p>Retirás tu pedido el día acordado, listo para celebrar.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="section on-ivory" id="contacto">
          <div className="wrap">
            <div className="section-head center" style={{ justifyContent: "center", textAlign: "center" }}>
              <div>
                <span className="eyebrow">Hablemos</span>
                <h2>Contacto</h2>
                <HeartRule />
              </div>
            </div>
            <div className="contact-grid">
              <div className="panel dark">
                <span className="icon">
                  <Seal />
                </span>
                <h3>Habilitada por Bromatología</h3>
                <p>
                  Elaboro alfajores, pastelería y postres con habilitación de la Dirección de Bromatología de la Municipalidad de San
                  Nicolás ({SITE.habilitacion}). Higiene y materias primas de calidad en cada pedido.
                </p>
              </div>
              <div className="panel">
                <span className="icon">
                  <Chat />
                </span>
                <h3>Pedidos y consultas</h3>
                <ul className="contact-list">
                  <li>
                    <Chat />
                    <a href={waLink(HELLO)} target="_blank" rel="noopener noreferrer">
                      WhatsApp {SITE.whatsappDisplay}
                    </a>
                  </li>
                  <li>
                    <Camera />
                    <a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noopener noreferrer">
                      @{SITE.instagram}
                    </a>
                  </li>
                  <li>
                    <Pin /> {SITE.city}
                  </li>
                  <li>
                    <Clock /> Pedidos con anticipación, según disponibilidad
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <span className="script">Gabi Rios</span>
          pastelería
          <div className="paws" aria-hidden="true">
            <Paw />
            <Paw />
          </div>
          © {new Date().getFullYear()} {SITE.name} · {SITE.city}
        </div>
      </footer>

      <a className="fab" href={waLink(HELLO)} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp">
        <Chat />
      </a>
    </>
  );
}
