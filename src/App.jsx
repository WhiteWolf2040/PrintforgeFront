import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Protectedroute from "./components/Protectedroute";
import Layout from "./components/Layout/Layout";

import Login from "./components/Login";
import Home from "./pages/dashboard/Home";
import Cotizaciones from "./pages/Cotizaciones/Cotizaciones";
import Clientes from "./pages/Clientes/Clientes";
import Pedidos from "./pages/Pedidos/Pedidos";
import PagosGastos from "./pages/Finanzas/PagosGastos";
import GastosTaller from "./pages/Finanzas/GastosTaller";
import Materiales from "./pages/Materiales/Materiales";
import Eventos from "./pages/Eventos/Eventos";
import Printforgelanding from "./components/Printforgelanding";


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/home"
          element={
            <Protectedroute>
              <Home />
            </Protectedroute>
          }
        />

        <Route element={<Layout seccion="Cotizaciones" volverA="/home" />}>
          <Route
            path="/cotizaciones"
            element={
              <Protectedroute>
                <Cotizaciones />
              </Protectedroute>
            }
          />
        </Route>

        <Route element={<Layout seccion="Clientes" volverA="/home" />}>
          <Route
            path="/clientes"
            element={
              <Protectedroute>
                <Clientes />
              </Protectedroute>
            }
          />
        </Route>

        <Route element={<Layout seccion="Seguimiento de Pedidos" volverA="/home" />}>
          <Route
            path="/pedidos"
            element={
              <Protectedroute>
                <Pedidos />
              </Protectedroute>
            }
          />
        </Route>

        <Route path="/cotizaciones/pendientes" element={<Navigate to="/cotizaciones" replace />} />

        <Route element={<Layout seccion="Pagos y Gastos" volverA="/home" />}>
          <Route path="/pagos-gastos" element={
            <Protectedroute>
              <PagosGastos />
            </Protectedroute>
          } />
        </Route>

        <Route element={<Layout seccion="Gastos de Taller" volverA="/home" />}>
          <Route path="/gastos-taller" element={
            <Protectedroute>
              <GastosTaller />
            </Protectedroute>
          } />
        </Route>

        <Route element={<Layout seccion="Materiales" volverA="/home" />}>
          <Route
            path="/materiales"
            element={
              <Protectedroute>
                <Materiales />
              </Protectedroute>
            }
          />
        </Route>

        <Route element={<Layout seccion="Eventos" volverA="/home" />}>
          <Route
            path="/eventos"
            element={
              <Protectedroute>
                <Eventos />
              </Protectedroute>
            }
          />
        </Route>

        <Route path="/" element={<Printforgelanding />} />
      </Routes>
    </Router>
  );
}

export default App;

        