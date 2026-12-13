import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import { AuthContext } from '../context/AuthContext';

const visitAdmin = (user) =>
  render(
    <AuthContext.Provider value={{ user, loading: false }}>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/" element={<p>Home</p>} />
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<ProtectedRoute role="ADMIN" />}>
            <Route path="/admin" element={<p>Admin area</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );

test.each([
  ['a visitor to the login page', null, 'Login page'],
  ['a normal user home', { role: 'USER' }, 'Home'],
  ['an admin to the admin area', { role: 'ADMIN' }, 'Admin area'],
])('sends %s', (_label, user, expected) => {
  visitAdmin(user);
  expect(screen.getByText(expected)).toBeInTheDocument();
});
