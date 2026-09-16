import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, PublicRoute } from './lib/auth';
import Layout from './components/layout/Layout';
import { Toaster } from './components/ui/toast';

const Loading = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="flex flex-col items-center gap-3">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      <span className="text-sm text-muted-foreground">Loading...</span>
    </div>
  </div>
);

const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Profile = React.lazy(() => import('./pages/Profile'));
const Calculator = React.lazy(() => import('./pages/Calculator'));
const Foods = React.lazy(() => import('./pages/Foods'));
const Recipes = React.lazy(() => import('./pages/Recipes'));
const RecipeDetail = React.lazy(() => import('./pages/RecipeDetail'));
const Recommendations = React.lazy(() => import('./pages/Recommendations'));
const MealPlanner = React.lazy(() => import('./pages/MealPlanner'));
const WeeklyPlanner = React.lazy(() => import('./pages/WeeklyPlanner'));
const Budget = React.lazy(() => import('./pages/Budget'));
const Pantry = React.lazy(() => import('./pages/Pantry'));
const Tracker = React.lazy(() => import('./pages/Tracker'));
const Statistics = React.lazy(() => import('./pages/Statistics'));
const Goals = React.lazy(() => import('./pages/Goals'));
const Insights = React.lazy(() => import('./pages/Insights'));
const ShoppingListPage = React.lazy(() => import('./pages/ShoppingList'));
const Notifications = React.lazy(() => import('./pages/Notifications'));
const Favorites = React.lazy(() => import('./pages/Favorites'));
const Achievements = React.lazy(() => import('./pages/Achievements'));
const Water = React.lazy(() => import('./pages/Water'));
const Weight = React.lazy(() => import('./pages/Weight'));

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/calculator" element={<Calculator />} />
            <Route path="/foods" element={<Foods />} />
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/recipes/:id" element={<RecipeDetail />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/meal-planner" element={<MealPlanner />} />
            <Route path="/weekly-planner" element={<WeeklyPlanner />} />
            <Route path="/budget" element={<Budget />} />
            <Route path="/pantry" element={<Pantry />} />
            <Route path="/tracker" element={<Tracker />} />
            <Route path="/statistics" element={<Statistics />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/water" element={<Water />} />
            <Route path="/weight" element={<Weight />} />
            <Route path="/shopping-list" element={<ShoppingListPage />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/favorites" element={<Favorites />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </Suspense>
  );
}
