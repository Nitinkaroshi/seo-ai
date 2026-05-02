import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import Layout from './components/Layout.jsx';
import ProjectList from './pages/ProjectList.jsx';
import CreateProject from './pages/CreateProject.jsx';
import ProjectDashboard from './pages/ProjectDashboard.jsx';
import OpportunityDetail from './pages/OpportunityDetail.jsx';
import ExecutionTracker from './pages/ExecutionTracker.jsx';
import Login from './pages/Login.jsx';
import Billing from './pages/Billing.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/projects" replace />} />
          <Route path="/projects" element={<ProjectList />} />
          <Route path="/projects/new" element={<CreateProject />} />
          <Route path="/projects/:id" element={<ProjectDashboard />} />
          <Route path="/projects/:id/opportunities/:oid" element={<OpportunityDetail />} />
          <Route path="/projects/:id/tracker" element={<ExecutionTracker />} />
          <Route path="/billing" element={<Billing />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
