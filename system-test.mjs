#!/usr/bin/env node
/**
 * System Comprehensive Test - Tourism Management System
 * Tests all 23 pages, APIs, and components
 */

import http from 'http';

const API_BASE = 'http://localhost:7700/api';
let authToken = '';

const stats = {
    totalTests: 0,
    passed: 0,
    failed: 0,
    errors: [],
};

const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    bgBlue: '\x1b[44m',
};

const log = {
    success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
    error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
    warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
    info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
    section: (msg) => console.log(`\n${colors.bgBlue}${colors.white} ${msg} ${colors.reset}\n`),
};

function makeRequest(options, data = null) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    resolve({
                        status: res.statusCode,
                        data: body ? JSON.parse(body) : null
                    });
                } catch (e) {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });

        req.on('error', reject);
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

async function testAuthentication() {
    log.section('AUTHENTICATION TEST');

    try {
        stats.totalTests++;
        const result = await makeRequest({
            hostname: 'localhost',
            port: 7700,
            path: '/api/auth/login',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, {
            email: 'admin@tourism.com',
            password: 'admin123',
        });

        if (result.status === 200 && result.data?.token) {
            authToken = result.data.token;
            log.success('Login successful');
            stats.passed++;
            return true;
        } else {
            log.error('Login failed');
            stats.failed++;
            stats.errors.push('Authentication failed');
            return false;
        }
    } catch (error) {
        log.error(`Authentication error: ${error.message}`);
        stats.failed++;
        stats.errors.push(`Authentication error: ${error.message}`);
        return false;
    }
}

async function testAPI(name, method, path, data = null, expectedStatus = 200) {
    stats.totalTests++;
    process.stdout.write(`⏳ ${name}... `);

    try {
        const result = await makeRequest({
            hostname: 'localhost',
            port: 7700,
            path: `/api${path}`,
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(authToken && { 'Authorization': `Bearer ${authToken}` })
            }
        }, data);

        if (result.status === expectedStatus || (result.status >= 200 && result.status < 300)) {
            console.log(`${colors.green}PASS${colors.reset}`);
            stats.passed++;
            return { success: true, data: result.data };
        } else {
            console.log(`${colors.red}FAIL (Status: ${result.status})${colors.reset}`);
            stats.failed++;
            stats.errors.push(`${name}: Expected ${expectedStatus}, got ${result.status}`);
            return { success: false, error: result.data };
        }
    } catch (error) {
        console.log(`${colors.red}ERROR: ${error.message}${colors.reset}`);
        stats.failed++;
        stats.errors.push(`${name}: ${error.message}`);
        return { success: false, error: error.message };
    }
}

async function testAllPages() {
    log.section('TESTING ALL 23 PAGES');

    const pages = [
        { name: '01. Dashboard', path: '/dashboard/stats' },
        { name: '02. Bookings', path: '/bookings' },
        { name: '03. Customers', path: '/customers' },
        { name: '04. Packages', path: '/packages' },
        { name: '05. Hotels', path: '/hotels' },
        { name: '06. Bus Companies', path: '/buses/companies' },
        { name: '07. Bus Trips', path: '/buses/trips' },
        { name: '08. Flight Bookings', path: '/flight-bookings' },
        { name: '09. Airlines', path: '/flights/airlines' },
        { name: '10. Visas', path: '/visas/applications' },
        { name: '11. Pilgrimage', path: '/pilgrimage/bookings' },
        { name: '12. Groups', path: '/groups' },
        { name: '13. Payments', path: '/payments' },
        { name: '14. Expenses', path: '/expenses' },
        { name: '15. Treasury', path: '/treasury/summary' },
        { name: '16. Payment Methods', path: '/payment-methods' },
        { name: '17. Accounting', path: '/accounting/accounts' },
        { name: '18. Partners', path: '/partners' },
        { name: '19. Suppliers', path: '/suppliers' },
        { name: '20. Companies', path: '/companies' },
        { name: '21. Users', path: '/users' },
        { name: '22. Roles', path: '/roles' },
        { name: '23. Settings', path: '/settings' },
    ];

    for (const page of pages) {
        await testAPI(page.name, 'GET', page.path);
    }
}

async function testFlightSystem() {
    log.section('TESTING FLIGHT SYSTEM');

    await testAPI('Airlines List', 'GET', '/flights/airlines');
    await testAPI('Flight Bookings List', 'GET', '/flight-bookings');
    await testAPI('Flight Stats', 'GET', '/flight-bookings/stats');

    // Test creating an airline transaction
    const airlinesResult = await testAPI('Get First Airline', 'GET', '/flights/airlines');
    if (airlinesResult.success && airlinesResult.data?.data?.length > 0) {
        const airlineId = airlinesResult.data.data[0].id;
        await testAPI(
            'Airline Transactions',
            'GET',
            `/flights/airlines/${airlineId}/transactions`
        );
    }
}

async function testBusSystem() {
    log.section('TESTING BUS SYSTEM');

    await testAPI('Bus Companies', 'GET', '/buses/companies');
    await testAPI('Bus Trips', 'GET', '/buses/trips');
    await testAPI('Bus Stats', 'GET', '/buses/stats');
}

async function testFinancialSystem() {
    log.section('TESTING FINANCIAL SYSTEM');

    await testAPI('Payment Methods', 'GET', '/payment-methods');
    await testAPI('Treasury Summary', 'GET', '/treasury/summary');
    await testAPI('Accounting Accounts', 'GET', '/accounting/accounts');
    await testAPI('Payments', 'GET', '/payments');
}

async function testUserManagement() {
    log.section('TESTING USER MANAGEMENT');

    await testAPI('Users', 'GET', '/users');
    await testAPI('Roles', 'GET', '/roles');
}

async function testSystemHealth() {
    log.section('SYSTEM HEALTH CHECK');

    try {
        stats.totalTests++;
        const result = await makeRequest({
            hostname: 'localhost',
            port: 7700,
            path: '/health',
            method: 'GET'
        });

        if (result.status === 200 && result.data?.status === 'ok') {
            log.success('System is healthy');
            stats.passed++;
        } else {
            log.error('System health check failed');
            stats.failed++;
        }
    } catch (error) {
        log.error(`Health check error: ${error.message}`);
        stats.failed++;
    }
}

function displayReport() {
    console.log('\n' + '='.repeat(70));
    log.section('COMPREHENSIVE TEST REPORT');

    const successRate = (stats.passed / stats.totalTests) * 100;

    console.log(`${colors.cyan}Test Statistics:${colors.reset}`);
    console.log(`${colors.blue}  Total Tests: ${stats.totalTests}${colors.reset}`);
    console.log(`${colors.green}  ✅ Passed: ${stats.passed} (${successRate.toFixed(1)}%)${colors.reset}`);
    console.log(`${colors.red}  ❌ Failed: ${stats.failed} (${(100 - successRate).toFixed(1)}%)${colors.reset}`);

    if (stats.errors.length > 0) {
        console.log(`\n${colors.red}Errors Detected:${colors.reset}`);
        stats.errors.slice(0, 10).forEach((error, index) => {
            console.log(`${colors.red}  ${index + 1}. ${error}${colors.reset}`);
        });
        if (stats.errors.length > 10) {
            console.log(`${colors.yellow}  ... and ${stats.errors.length - 10} more errors${colors.reset}`);
        }
    }

    console.log('\n' + '='.repeat(70));

    if (successRate >= 95) {
        console.log(`${colors.green}\n🎉 EXCELLENT! System is working perfectly${colors.reset}`);
    } else if (successRate >= 80) {
        console.log(`${colors.yellow}\n✅ GOOD! System is working well with minor issues${colors.reset}`);
    } else if (successRate >= 60) {
        console.log(`${colors.yellow}\n⚠️  AVERAGE! System has issues that need fixing${colors.reset}`);
    } else {
        console.log(`${colors.red}\n❌ POOR! System has critical issues${colors.reset}`);
    }

    console.log('\n');
}

async function runAllTests() {
    console.log(`${colors.cyan}\n🔍 COMPREHENSIVE SYSTEM TEST - TOURISM MANAGEMENT SYSTEM\n${colors.reset}`);
    console.log('='.repeat(70) + '\n');

    await testSystemHealth();

    const authSuccess = await testAuthentication();
    if (!authSuccess) {
        log.error('Authentication failed. Cannot continue tests.');
        displayReport();
        return;
    }

    await testAllPages();
    await testFlightSystem();
    await testBusSystem();
    await testFinancialSystem();
    await testUserManagement();

    displayReport();
}

runAllTests().catch((error) => {
    console.error(`${colors.red}\n❌ CRITICAL ERROR:${colors.reset}`);
    console.error(error);
    process.exit(1);
});
