// Renders the whole app (router, header, pages) at a given address, with a fresh store
// and the fake API. Logged-in tests start already signed in, like a returning visitor.
import React from 'react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { render } from '@testing-library/react'
import App from '../App'
import apiSlice from '../features/user/apiSlice'
import authReducer from '../features/user/authSlice'
import { installFakeApi, reply } from './fakeApi'
import { products, seasons, demoUser, adminUser } from './fixtures'

export const makeStore = (user) => configureStore({
    reducer: { auth: authReducer, [apiSlice.reducerPath]: apiSlice.reducer },
    middleware: (getDefault) => getDefault().concat(apiSlice.middleware),
    preloadedState: user
        ? { auth: { user, isUserLoggedIn: true, userFullName: user.name, authInitialized: true } }
        : undefined
})

export const defaultRoutes = (user) => ({
    'GET /product': () => products,
    'GET /product/:id': ({ params }) => products.find((p) => p._id === params.id) || reply(404, { message: 'Product not found' }),
    'GET /bundle': () => [],
    'GET /fruit-season': () => ({ seasons }),
    'GET /basket': () => [],
    'GET /order/my': () => [],
    'GET /user/profile': () => user || reply(401, { message: 'Unauthorized' }),
    'POST /user/logout': () => ({ message: 'Logged out' })
})

/**
 * @param {string} route   address to open, e.g. '/allProduct?category=…'
 * @param {object} options { as: 'guest' | 'user' | 'admin', routes: {...overrides}, state: history state }
 */
export const renderApp = (route = '/', { as = 'guest', routes = {}, state } = {}) => {
    const user = as === 'admin' ? adminUser : as === 'user' ? demoUser : null
    const api = installFakeApi({ ...defaultRoutes(user), ...routes })
    window.history.replaceState(state ? { usr: state, key: 'test', idx: 0 } : null, '', route)
    const store = makeStore(user)
    const utils = render(<Provider store={store}><App /></Provider>)
    return { ...utils, api, store }
}

export const currentPath = () => window.location.pathname + window.location.search
