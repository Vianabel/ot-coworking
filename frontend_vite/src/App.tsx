import {BrowserRouter, Routes, Route, Navigate, Outlet} from 'react-router-dom';
import {AuthProvider} from './auth/AuthContext';
import {ProtectedRoute} from './auth/ProtectedRoute';
import {LoginPage} from './pages/Auth/LoginPage';
import {RegisterPage} from './pages/Auth/RegisterPage';
import {HomePage} from './pages/Home/HomePage';
import CoworkingPage from "./pages/Coworking/CoworkingPage";
import CoworkingDetailPage from "./pages/Coworking/CoworkingDetailPage";
import AdminCoworkingPage from "./pages/Admin/AdminCoworkingPage";
import AdminCoworkingForm from "./pages/Admin/AdminCoworkingForm";
import AdminCategoryPage from "./pages/Admin/AdminCategoryPage";
import AdminCategoryForm from "./pages/Admin/AdminCategoryForm";
import AdminFacilityCategoryPage from "./pages/Admin/AdminFacilityCategoryPage";
import AdminFacilityCategoryForm from "./pages/Admin/AdminFacilityCategoryForm";
import AdminFacilityTypePage from "./pages/Admin/AdminFacilityTypePage";
import AdminFacilityTypeForm from "./pages/Admin/AdminFacilityTypeForm";
import AdminFacilityTypeDetailPage from "./pages/Admin/AdminFacilityTypeDetailPage";
import AdminFacilityPropertyForm from "./pages/Admin/AdminFacilityPropertyForm";
import AdminCoworkingPictureForm from "./pages/Admin/AdminCoworkingPictureForm";
import AdminLocationPage from "./pages/Admin/AdminLocationPage";
import AdminLocationForm from "./pages/Admin/AdminLocationForm";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import AdminCoworkingFacilityPage from "./pages/Admin/AdminCoworkingFacilityPage";
import React from "react";
import ProfilePage from "./pages/Client/ProfilePage";
import ClientPaymentsPage from "./pages/Client/ClientPaymentsPage";
import {CompareProvider} from "./CompareContext";
import { ComparePanel } from './components/ComparePanel';
import FavoritePage from "./pages/Client/FavoritePage";
import AdminFeedbacksPage from "./pages/Admin/AdminFeedbacksPage";
import {GoogleSuccessHandler} from "./components/GoogleSuccessHandler";
import StatisticsMainPage from "./pages/Admin/statistics/StatisticsMainPage";
import FinanceStatisticsPage from "./pages/Admin/statistics/FinanceStatisticsPage";
import BookingsStatisticsPage from "./pages/Admin/statistics/BookingsStatisticsPage";
import UsersStatisticsPage from "./pages/Admin/statistics/UsersStatisticsPage";
import FeedbackStatisticsPage from "./pages/Admin/statistics/FeedbackStatisticsPage";
import CoworkingsStatisticsPage from "./pages/Admin/statistics/CoworkingsStatisticsPage";
import {GoogleCallbackPage} from "./pages/Auth/GoogleCallbackPage";
import RawDataExportPage from "./pages/Admin/statistics/RawDataExportPage";

function App() {
    return (
        <CompareProvider>
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login" element={<LoginPage/>}/>
                        <Route path="/register" element={<RegisterPage/>}/>
                        <Route path="/coworkings" element={<CoworkingPage/>}/>
                        <Route path="/coworkings/:id" element={<CoworkingDetailPage/>}/>
                        <Route path="/profiles" element={<ProfilePage/>}/>
                        <Route path="/rentals" element={<ClientPaymentsPage/>}/>
                        <Route path="/favorites" element={<FavoritePage />} />
                        <Route path="/login/success" element={<GoogleCallbackPage />} />
                        <Route
                            path=""
                            element={
                                <ProtectedRoute requiredRole="administrator">
                                    <Outlet/>
                                </ProtectedRoute>
                            }
                        >
                            <Route index element={<AdminDashboard/>}/>
                            <Route path="/admin/statistics" element={<StatisticsMainPage />} />
                            <Route path="/admin/statistics/finance" element={<FinanceStatisticsPage />} />
                            <Route path="/admin/statistics/bookings" element={<BookingsStatisticsPage />} />
                            <Route path="/admin/statistics/users" element={<UsersStatisticsPage />} />
                            <Route path="/admin/statistics/coworkings" element={<CoworkingsStatisticsPage />} />
                            <Route path="/admin/statistics/feedback" element={<FeedbackStatisticsPage />} />
                            <Route path="/admin/statistics/raw-data-export" element={<RawDataExportPage />} />
                            <Route path="/admin/coworkings" element={<AdminCoworkingPage/>}/>
                            <Route path="/admin/coworkings/add" element={<AdminCoworkingForm/>}/>
                            <Route path="/admin/coworkings/edit/:id" element={<AdminCoworkingForm/>}/>
                            <Route path="/admin/coworkings/feedback/:id" element={<AdminFeedbacksPage/>}/>
                            <Route path="/admin/categories" element={<AdminCategoryPage/>}/>
                            <Route path="/admin/categories/add" element={<AdminCategoryForm/>}/>
                            <Route path="/admin/categories/edit/:id" element={<AdminCategoryForm/>}/>
                            <Route path="/admin/facility-categories" element={<AdminFacilityCategoryPage/>}/>
                            <Route path="/admin/facility-categories/add" element={<AdminFacilityCategoryForm/>}/>
                            <Route path="/admin/facility-categories/edit/:id" element={<AdminFacilityCategoryForm/>}/>
                            <Route path="/admin/facility-types" element={<AdminFacilityTypePage/>}/>
                            <Route path="/admin/facility-types/add" element={<AdminFacilityTypeForm/>}/>
                            <Route path="/admin/facility-types/edit/:id" element={<AdminFacilityTypeForm/>}/>
                            <Route path="/admin/facility-types/:id" element={<AdminFacilityTypeDetailPage/>}/>
                            <Route path="/admin/facility-properties/add/:facilityTypeId"
                                   element={<AdminFacilityPropertyForm/>}/>
                            <Route path="/admin/facility-properties/edit/:facilityTypeId/:id"
                                   element={<AdminFacilityPropertyForm/>}/>
                            <Route path="/admin/coworkings/:coworkingId/pictures/add"
                                   element={<AdminCoworkingPictureForm/>}/>
                            <Route path="/admin/coworkings/:coworkingId/pictures/edit/:pictureId"
                                   element={<AdminCoworkingPictureForm/>}/>
                            <Route path="/admin/locations" element={<AdminLocationPage/>}/>
                            <Route path="/admin/locations/add" element={<AdminLocationForm/>}/>
                            <Route path="/admin/locations/edit/:id" element={<AdminLocationForm/>}/>
                            <Route path="/admin/dashboard" element={<AdminDashboard/>}/>
                            <Route path="/admin/coworkings/:coworkingId/facilities"
                                   element={<AdminCoworkingFacilityPage/>}/>
                        </Route>

                        <Route path="/" element={
                            <ProtectedRoute>
                                <HomePage/>
                            </ProtectedRoute>
                        }/>

                        <Route path="*" element={<Navigate to="/dashboard"/>}/>

                    </Routes>
                    <ComparePanel />
                </BrowserRouter>
            </AuthProvider>
        </CompareProvider>
    );
}

export default App;