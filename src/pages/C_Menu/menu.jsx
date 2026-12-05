
import { Link } from 'wouter';
import CajaMenu from '../../componentes/Caja.jsx';
import Layout from '../../componentes/Layout.jsx';
import PerfilMini from '../../componentes/miniperfil/miniP.jsx';
import { esQA } from '../../game/utilidades/permisos.js';

import './menu.css';

export default function Menu() {

    return (
        <Layout>
            <PerfilMini />

            <CajaMenu className="menu-caja">
                <div className="contenido">

                    <h1 className="menu-titulo">
                        Cozzy<span className="menu-titulo__marca">&</span>Cosso
                    </h1>

                    <Link href="/niveles" className="btn-menu">Jugar</Link>

                    <Link href="/misLogros" className="btn-menu">
                        Mis Logros
                    </Link>

                    {esQA() && (
                        <Link href="/listaUsuarios" className="btn-menu">
                            Lista de usuarios
                        </Link>
                    )}

                    <Link href="/ajustes" className="btn-menu">
                        Ajustes
                    </Link>

                    <Link href="/niveles" className="btn-menu">
                        Lista de niveles
                    </Link>

                </div>
            </CajaMenu>
        </Layout>
    );
}
