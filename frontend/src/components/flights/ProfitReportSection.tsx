import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { TrendingUp, TrendingDown, DollarSign, Calendar, Filter } from 'lucide-react';
import dayjs from 'dayjs';

export default function ProfitReportSection() {
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [airlineFilter, setAirlineFilter] = useState('');

    // Fetch all bookings with financials
    const { data: bookings, isLoading } = useQuery({
        queryKey: ['profit-report', dateFrom, dateTo, airlineFilter],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (dateFrom) params.append('from', dateFrom);
            if (dateTo) params.append('to', dateTo);
            if (airlineFilter) params.append('airlineId', airlineFilter);
            params.append('status', 'confirmed'); // Only confirmed bookings

            const res = await api.get(`/flight-bookings?${params.toString()}`);
            return res.data.data;
        }
    });

    // Fetch airlines for filter
    const { data: airlines } = useQuery({
        queryKey: ['airlines'],
        queryFn: async () => {
            const res = await api.get('/flights/airlines');
            return res.data.data;
        }
    });

    // Calculate totals
    const totals = bookings?.reduce((acc: any, item: any) => {
        const booking = item.booking || item;
        return {
            totalRevenue: acc.totalRevenue + (booking.totalAmount || 0),
            totalCost: acc.totalCost + ((booking.supplierCost || 0) * (booking.totalPassengers || 1)),
            totalProfit: acc.totalProfit + (booking.netProfit || 0),
            bookingsCount: acc.bookingsCount + 1,
        };
    }, {
        totalRevenue: 0,
        totalCost: 0,
        totalProfit: 0,
        bookingsCount: 0
    }) || { totalRevenue: 0, totalCost: 0, totalProfit: 0, bookingsCount: 0 };

    const profitMargin = totals.totalRevenue > 0
        ? (totals.totalProfit / totals.totalRevenue * 100).toFixed(2)
        : '0.00';

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <TrendingUp className="w-7 h-7 text-green-600" />
                        تقرير صافي الأرباح
                    </h2>
                    <p className="text-gray-500 mt-1">عرض تفصيلي لجميع الحجوزات وأرباحها</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <div className="flex flex-wrap gap-4 items-end">
                    <div className="w-[180px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">من تاريخ</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-green-500"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                        />
                    </div>

                    <div className="w-[180px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">إلى تاريخ</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-green-500"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                        />
                    </div>

                    <div className="w-[200px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">شركة الطيران</label>
                        <select
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-green-500"
                            value={airlineFilter}
                            onChange={(e) => setAirlineFilter(e.target.value)}
                        >
                            <option value="">الكل</option>
                            {airlines?.map((airline: any) => (
                                <option key={airline.id} value={airline.id}>{airline.nameAr}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-blue-700 text-sm font-medium">إجمالي المبيعات</p>
                            <p className="text-3xl font-bold text-blue-900 mt-1">{totals.totalRevenue.toLocaleString()}</p>
                            <p className="text-blue-600 text-xs mt-1">ج.م</p>
                        </div>
                        <DollarSign className="w-8 h-8 text-blue-600" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-xl border border-orange-200">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-orange-700 text-sm font-medium">إجمالي التكاليف</p>
                            <p className="text-3xl font-bold text-orange-900 mt-1">{totals.totalCost.toLocaleString()}</p>
                            <p className="text-orange-600 text-xs mt-1">ج.م</p>
                        </div>
                        <TrendingDown className="w-8 h-8 text-orange-600" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-green-700 text-sm font-medium">صافي الربح</p>
                            <p className="text-3xl font-bold text-green-900 mt-1">{totals.totalProfit.toLocaleString()}</p>
                            <p className="text-green-600 text-xs mt-1">ج.م ({profitMargin}%)</p>
                        </div>
                        <TrendingUp className="w-8 h-8 text-green-600" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-purple-700 text-sm font-medium">عدد الحجوزات</p>
                            <p className="text-3xl font-bold text-purple-900 mt-1">{totals.bookingsCount}</p>
                            <p className="text-purple-600 text-xs mt-1">حجز مؤكد</p>
                        </div>
                        <Calendar className="w-8 h-8 text-purple-600" />
                    </div>
                </div>
            </div>

            {/* Detailed Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">رقم الحجز</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">العميل</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الشركة</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">سعر البيع</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التكلفة</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">صافي الربح</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">%</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
                                    </td>
                                </tr>
                            ) : bookings?.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                                        لا توجد حجوزات مطابقة للفلتر
                                    </td>
                                </tr>
                            ) : (
                                bookings?.map((item: any) => {
                                    const booking = item.booking || item;
                                    const airline = item.airline || {};
                                    const totalCost = (booking.supplierCost || 0) * (booking.totalPassengers || 1);
                                    const margin = booking.totalAmount > 0
                                        ? ((booking.netProfit || 0) / booking.totalAmount * 100).toFixed(1)
                                        : '0.0';

                                    return (
                                        <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-blue-600 font-bold">
                                                {booking.bookingReference}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {dayjs(booking.bookingDate).format('YYYY-MM-DD')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">{booking.customerName}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                                {airline.nameAr || booking.airlineId}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600">
                                                {(booking.totalAmount || 0).toLocaleString()} ج.م
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-orange-600">
                                                {totalCost.toLocaleString()} ج.م
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                                                {(booking.netProfit || 0).toLocaleString()} ج.م
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 text-xs rounded-full font-bold ${parseFloat(margin) > 20 ? 'bg-green-100 text-green-800' :
                                                        parseFloat(margin) > 10 ? 'bg-yellow-100 text-yellow-800' :
                                                            'bg-red-100 text-red-800'
                                                    }`}>
                                                    {margin}%
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
