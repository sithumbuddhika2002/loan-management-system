import { Routes, Route } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import LoanApplication from './components/LoanApplication';
import LoanList from './components/LoanList';
import Statement from './components/Statement';
import Notifications from './components/Notifications';
import Layout from './components/Layout';
import RepaymentHistory from './components/RepaymentHistory';
import LoanUpdate from './components/LoanUpdate';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/apply" element={<LoanApplication />} />
        <Route path="/loans" element={<LoanList />} />
        <Route path="/update/:id" element={<LoanUpdate />} />
        <Route path="/statement/:id" element={<Statement />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/repaymentHistory" element={<RepaymentHistory />} />
      </Route>
    </Routes>
  );
}

export default App;