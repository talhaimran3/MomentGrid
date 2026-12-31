var e = Object.create,
    t = Object.defineProperty,
    n = Object.getOwnPropertyDescriptor,
    r = Object.getOwnPropertyNames,
    i = Object.getPrototypeOf,
    a = Object.prototype.hasOwnProperty,
    o = (e, t) => () => (t || (e((t = {
        exports: {}
    }).exports, t), e = null), t.exports),
    s = (e, i, o, s) => {
        if (i && typeof i == `object` || typeof i == `function`)
            for (var c = r(i), l = 0, u = c.length, d; l < u; l++) d = c[l], !a.call(e, d) && d !== o && t(e, d, {
                get: (e => i[e]).bind(null, d),
                enumerable: !(s = n(i, d)) || s.enumerable
            });
        return e
    },
    c = (n, r, a) => (a = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule ? t(a, `default`, {
        value: n,
        enumerable: !0
    }) : a, n));
(function() {
    let e = document.createElement(`link`).relList;
    if (e && e.supports && e.supports(`modulepreload`)) return;
    for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
    new MutationObserver(e => {
        for (let t of e)
            if (t.type === `childList`)
                for (let e of t.addedNodes) e.tagName === `LINK` && e.rel === `modulepreload` && n(e)
    }).observe(document, {
        childList: !0,
        subtree: !0
    });

    function t(e) {
        let t = {};
        return e.integrity && (t.integrity = e.integrity), e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy), e.crossOrigin === `use-credentials` ? t.credentials = `include` : e.crossOrigin === `anonymous` ? t.credentials = `omit` : t.credentials = `same-origin`, t
    }

    function n(e) {
        if (e.ep) return;
        e.ep = !0;
        let n = t(e);
        fetch(e.href, n)
    }
})();
var l = o((e => {
        var t = Symbol.for(`react.element`),
            n = Symbol.for(`react.portal`),
            r = Symbol.for(`react.fragment`),
            i = Symbol.for(`react.strict_mode`),
            a = Symbol.for(`react.profiler`),
            o = Symbol.for(`react.provider`),
            s = Symbol.for(`react.context`),
            c = Symbol.for(`react.forward_ref`),
            l = Symbol.for(`react.suspense`),
            u = Symbol.for(`react.memo`),
            d = Symbol.for(`react.lazy`),
            f = Symbol.iterator;

        function p(e) {
            return typeof e != `object` || !e ? null : (e = f && e[f] || e[`@@iterator`], typeof e == `function` ? e : null)
        }
        var m = {
                isMounted: function() {
                    return !1
                },
                enqueueForceUpdate: function() {},
                enqueueReplaceState: function() {},
                enqueueSetState: function() {}
            },
            h = Object.assign,
            g = {};

        function _(e, t, n) {
            this.props = e, this.context = t, this.refs = g, this.updater = n || m
        }
        _.prototype.isReactComponent = {}, _.prototype.setState = function(e, t) {
            if (typeof e != `object` && typeof e != `function` && e != null) throw Error(`setState(...): takes an object of state variables to update or a function which returns an object of state variables.`);
            this.updater.enqueueSetState(this, e, t, `setState`)
        }, _.prototype.forceUpdate = function(e) {
            this.updater.enqueueForceUpdate(this, e, `forceUpdate`)
        };

        function v() {}
        v.prototype = _.prototype;

        function y(e, t, n) {
            this.props = e, this.context = t, this.refs = g, this.updater = n || m
        }
        var b = y.prototype = new v;
        b.constructor = y, h(b, _.prototype), b.isPureReactComponent = !0;
        var x = Array.isArray,
            S = Object.prototype.hasOwnProperty,
            C = {
                current: null
            },
            w = {
                key: !0,
                ref: !0,
                __self: !0,
                __source: !0
            };

        function T(e, n, r) {
            var i, a = {},
                o = null,
                s = null;
            if (n != null)
                for (i in n.ref !== void 0 && (s = n.ref), n.key !== void 0 && (o = `` + n.key), n) S.call(n, i) && !w.hasOwnProperty(i) && (a[i] = n[i]);
            var c = arguments.length - 2;
            if (c === 1) a.children = r;
            else if (1 < c) {
                for (var l = Array(c), u = 0; u < c; u++) l[u] = arguments[u + 2];
                a.children = l
            }
            if (e && e.defaultProps)
                for (i in c = e.defaultProps, c) a[i] === void 0 && (a[i] = c[i]);
            return {
                $$typeof: t,
                type: e,
                key: o,
                ref: s,
                props: a,
                _owner: C.current
            }
        }

        function E(e, n) {
            return {
                $$typeof: t,
                type: e.type,
                key: n,
                ref: e.ref,
                props: e.props,
                _owner: e._owner
            }
        }

        function D(e) {
            return typeof e == `object` && !!e && e.$$typeof === t
        }

        function O(e) {
            var t = {
                "=": `=0`,
                ":": `=2`
            };
            return `$` + e.replace(/[=:]/g, function(e) {
                return t[e]
            })
        }
        var k = /\/+/g;

        function A(e, t) {
            return typeof e == `object` && e && e.key != null ? O(`` + e.key) : t.toString(36)
        }

        function ee(e, r, i, a, o) {
            var s = typeof e;
            (s === `undefined` || s === `boolean`) && (e = null);
            var c = !1;
            if (e === null) c = !0;
            else switch (s) {
                case `string`:
                case `number`:
                    c = !0;
                    break;
                case `object`:
                    switch (e.$$typeof) {
                        case t:
                        case n:
                            c = !0
                    }
            }
            if (c) return c = e, o = o(c), e = a === `` ? `.` + A(c, 0) : a, x(o) ? (i = ``, e != null && (i = e.replace(k, `$&/`) + `/`), ee(o, r, i, ``, function(e) {
                return e
            })) : o != null && (D(o) && (o = E(o, i + (!o.key || c && c.key === o.key ? `` : (`` + o.key).replace(k, `$&/`) + `/`) + e)), r.push(o)), 1;
            if (c = 0, a = a === `` ? `.` : a + `:`, x(e))
                for (var l = 0; l < e.length; l++) {
                    s = e[l];
                    var u = a + A(s, l);
                    c += ee(s, r, i, u, o)
                } else if (u = p(e), typeof u == `function`)
                    for (e = u.call(e), l = 0; !(s = e.next()).done;) s = s.value, u = a + A(s, l++), c += ee(s, r, i, u, o);
                else if (s === `object`) throw r = String(e), Error(`Objects are not valid as a React child (found: ` + (r === `[object Object]` ? `object with keys {` + Object.keys(e).join(`, `) + `}` : r) + `). If you meant to render a collection of children, use an array instead.`);
            return c
        }

        function te(e, t, n) {
            if (e == null) return e;
            var r = [],
                i = 0;
            return ee(e, r, ``, ``, function(e) {
                return t.call(n, e, i++)
            }), r
        }

        function j(e) {
            if (e._status === -1) {
                var t = e._result;
                t = t(), t.then(function(t) {
                    (e._status === 0 || e._status === -1) && (e._status = 1, e._result = t)
                }, function(t) {
                    (e._status === 0 || e._status === -1) && (e._status = 2, e._result = t)
                }), e._status === -1 && (e._status = 0, e._result = t)
            }
            if (e._status === 1) return e._result.default;
            throw e._result
        }
        var M = {
                current: null
            },
            ne = {
                transition: null
            },
            re = {
                ReactCurrentDispatcher: M,
                ReactCurrentBatchConfig: ne,
                ReactCurrentOwner: C
            };

        function N() {
            throw Error(`act(...) is not supported in production builds of React.`)
        }
        e.Children = {
            map: te,
            forEach: function(e, t, n) {
                te(e, function() {
                    t.apply(this, arguments)
                }, n)
            },
            count: function(e) {
                var t = 0;
                return te(e, function() {
                    t++
                }), t
            },
            toArray: function(e) {
                return te(e, function(e) {
                    return e
                }) || []
            },
            only: function(e) {
                if (!D(e)) throw Error(`React.Children.only expected to receive a single React element child.`);
                return e
            }
        }, e.Component = _, e.Fragment = r, e.Profiler = a, e.PureComponent = y, e.StrictMode = i, e.Suspense = l, e.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = re, e.act = N, e.cloneElement = function(e, n, r) {
            if (e == null) throw Error(`React.cloneElement(...): The argument must be a React element, but you passed ` + e + `.`);
            var i = h({}, e.props),
                a = e.key,
                o = e.ref,
                s = e._owner;
            if (n != null) {
                if (n.ref !== void 0 && (o = n.ref, s = C.current), n.key !== void 0 && (a = `` + n.key), e.type && e.type.defaultProps) var c = e.type.defaultProps;
                for (l in n) S.call(n, l) && !w.hasOwnProperty(l) && (i[l] = n[l] === void 0 && c !== void 0 ? c[l] : n[l])
            }
            var l = arguments.length - 2;
            if (l === 1) i.children = r;
            else if (1 < l) {
                c = Array(l);
                for (var u = 0; u < l; u++) c[u] = arguments[u + 2];
                i.children = c
            }
            return {
                $$typeof: t,
                type: e.type,
                key: a,
                ref: o,
                props: i,
                _owner: s
            }
        }, e.createContext = function(e) {
            return e = {
                $$typeof: s,
                _currentValue: e,
                _currentValue2: e,
                _threadCount: 0,
                Provider: null,
                Consumer: null,
                _defaultValue: null,
                _globalName: null
            }, e.Provider = {
                $$typeof: o,
                _context: e
            }, e.Consumer = e
        }, e.createElement = T, e.createFactory = function(e) {
            var t = T.bind(null, e);
            return t.type = e, t
        }, e.createRef = function() {
            return {
                current: null
            }
        }, e.forwardRef = function(e) {
            return {
                $$typeof: c,
                render: e
            }
        }, e.isValidElement = D, e.lazy = function(e) {
            return {
                $$typeof: d,
                _payload: {
                    _status: -1,
                    _result: e
                },
                _init: j
            }
        }, e.memo = function(e, t) {
            return {
                $$typeof: u,
                type: e,
                compare: t === void 0 ? null : t
            }
        }, e.startTransition = function(e) {
            var t = ne.transition;
            ne.transition = {};
            try {
                e()
            } finally {
                ne.transition = t
            }
        }, e.unstable_act = N, e.useCallback = function(e, t) {
            return M.current.useCallback(e, t)
        }, e.useContext = function(e) {
            return M.current.useContext(e)
        }, e.useDebugValue = function() {}, e.useDeferredValue = function(e) {
            return M.current.useDeferredValue(e)
        }, e.useEffect = function(e, t) {
            return M.current.useEffect(e, t)
        }, e.useId = function() {
            return M.current.useId()
        }, e.useImperativeHandle = function(e, t, n) {
            return M.current.useImperativeHandle(e, t, n)
        }, e.useInsertionEffect = function(e, t) {
            return M.current.useInsertionEffect(e, t)
        }, e.useLayoutEffect = function(e, t) {
            return M.current.useLayoutEffect(e, t)
        }, e.useMemo = function(e, t) {
            return M.current.useMemo(e, t)
        }, e.useReducer = function(e, t, n) {
            return M.current.useReducer(e, t, n)
        }, e.useRef = function(e) {
            return M.current.useRef(e)
        }, e.useState = function(e) {
            return M.current.useState(e)
        }, e.useSyncExternalStore = function(e, t, n) {
            return M.current.useSyncExternalStore(e, t, n)
        }, e.useTransition = function() {
            return M.current.useTransition()
        }, e.version = `18.3.1`
    })),
    u = o(((e, t) => {
        t.exports = l()
    })),
    d = o((e => {
        var t = u(),
            n = Symbol.for(`react.element`),
            r = Symbol.for(`react.fragment`),
            i = Object.prototype.hasOwnProperty,
            a = t.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,
            o = {
                key: !0,
                ref: !0,
                __self: !0,
                __source: !0
            };

        function s(e, t, r) {
            var s, c = {},
                l = null,
                u = null;
            for (s in r !== void 0 && (l = `` + r), t.key !== void 0 && (l = `` + t.key), t.ref !== void 0 && (u = t.ref), t) i.call(t, s) && !o.hasOwnProperty(s) && (c[s] = t[s]);
            if (e && e.defaultProps)
                for (s in t = e.defaultProps, t) c[s] === void 0 && (c[s] = t[s]);
            return {
                $$typeof: n,
                type: e,
                key: l,
                ref: u,
                props: c,
                _owner: a.current
            }
        }
        e.Fragment = r, e.jsx = s, e.jsxs = s
    })),
    f = o(((e, t) => {
        t.exports = d()
    })),
    p = o(((e, t) => {
        t.exports = `SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED`
    })),
    m = o(((e, t) => {
        var n = p();

        function r() {}

        function i() {}
        i.resetWarningCache = r, t.exports = function() {
            function e(e, t, r, i, a, o) {
                if (o !== n) {
                    var s = Error("Calling PropTypes validators directly is not supported by the `prop-types` package. Use PropTypes.checkPropTypes() to call them. Read more at http://fb.me/use-check-prop-types");
                    throw s.name = `Invariant Violation`, s
                }
            }
            e.isRequired = e;

            function t() {
                return e
            }
            var a = {
                array: e,
                bigint: e,
                bool: e,
                func: e,
                number: e,
                object: e,
                string: e,
                symbol: e,
                any: e,
                arrayOf: t,
                element: e,
                elementType: e,
                instanceOf: t,
                node: e,
                objectOf: t,
                oneOf: t,
                oneOfType: t,
                shape: t,
                exact: t,
                checkPropTypes: i,
                resetWarningCache: r
            };
            return a.PropTypes = a, a
        }
    })),
    h = o(((e, t) => {
        t.exports = m()()
    })),
    g = o(((e, t) => {
        var n = typeof Element < `u`,
            r = typeof Map == `function`,
            i = typeof Set == `function`,
            a = typeof ArrayBuffer == `function` && !!ArrayBuffer.isView;

        function o(e, t) {
            if (e === t) return !0;
            if (e && t && typeof e == `object` && typeof t == `object`) {
                if (e.constructor !== t.constructor) return !1;
                var s, c, l;
                if (Array.isArray(e)) {
                    if (s = e.length, s != t.length) return !1;
                    for (c = s; c-- !== 0;)
                        if (!o(e[c], t[c])) return !1;
                    return !0
                }
                var u;
                if (r && e instanceof Map && t instanceof Map) {
                    if (e.size !== t.size) return !1;
                    for (u = e.entries(); !(c = u.next()).done;)
                        if (!t.has(c.value[0])) return !1;
                    for (u = e.entries(); !(c = u.next()).done;)
                        if (!o(c.value[1], t.get(c.value[0]))) return !1;
                    return !0
                }
                if (i && e instanceof Set && t instanceof Set) {
                    if (e.size !== t.size) return !1;
                    for (u = e.entries(); !(c = u.next()).done;)
                        if (!t.has(c.value[0])) return !1;
                    return !0
                }
                if (a && ArrayBuffer.isView(e) && ArrayBuffer.isView(t)) {
                    if (s = e.length, s != t.length) return !1;
                    for (c = s; c-- !== 0;)
                        if (e[c] !== t[c]) return !1;
                    return !0
                }
                if (e.constructor === RegExp) return e.source === t.source && e.flags === t.flags;
                if (e.valueOf !== Object.prototype.valueOf && typeof e.valueOf == `function` && typeof t.valueOf == `function`) return e.valueOf() === t.valueOf();
                if (e.toString !== Object.prototype.toString && typeof e.toString == `function` && typeof t.toString == `function`) return e.toString() === t.toString();
                if (l = Object.keys(e), s = l.length, s !== Object.keys(t).length) return !1;
                for (c = s; c-- !== 0;)
                    if (!Object.prototype.hasOwnProperty.call(t, l[c])) return !1;
                if (n && e instanceof Element) return !1;
                for (c = s; c-- !== 0;)
                    if (!((l[c] === `_owner` || l[c] === `__v` || l[c] === `__o`) && e.$$typeof) && !o(e[l[c]], t[l[c]])) return !1;
                return !0
            }
            return e !== e && t !== t
        }
        t.exports = function(e, t) {
            try {
                return o(e, t)
            } catch (e) {
                if ((e.message || ``).match(/stack|recursion/i)) return console.warn(`react-fast-compare cannot handle circular refs`), !1;
                throw e
            }
        }
    })),
    _ = o(((e, t) => {
        t.exports = function(e, t, n, r, i, a, o, s) {
            if (!e) {
                var c;
                if (t === void 0) c = Error(`Minified exception occurred; use the non-minified dev environment for the full error message and additional helpful warnings.`);
                else {
                    var l = [n, r, i, a, o, s],
                        u = 0;
                    c = Error(t.replace(/%s/g, function() {
                        return l[u++]
                    })), c.name = `Invariant Violation`
                }
                throw c.framesToPop = 1, c
            }
        }
    })),
    v = o(((e, t) => {
        t.exports = function(e, t, n, r) {
            var i = n ? n.call(r, e, t) : void 0;
            if (i !== void 0) return !!i;
            if (e === t) return !0;
            if (typeof e != `object` || !e || typeof t != `object` || !t) return !1;
            var a = Object.keys(e),
                o = Object.keys(t);
            if (a.length !== o.length) return !1;
            for (var s = Object.prototype.hasOwnProperty.bind(t), c = 0; c < a.length; c++) {
                var l = a[c];
                if (!s(l)) return !1;
                var u = e[l],
                    d = t[l];
                if (i = n ? n.call(r, u, d, l) : void 0, i === !1 || i === void 0 && u !== d) return !1
            }
            return !0
        }
    })),
    y = f(),
    b = c(u()),
    x = c(h()),
    S = c(g()),
    C = c(_()),
    w = c(v());

function T() {
    return T = Object.assign || function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var n = arguments[t];
            for (var r in n) Object.prototype.hasOwnProperty.call(n, r) && (e[r] = n[r])
        }
        return e
    }, T.apply(this, arguments)
}

function E(e, t) {
    e.prototype = Object.create(t.prototype), e.prototype.constructor = e, D(e, t)
}

function D(e, t) {
    return D = Object.setPrototypeOf || function(e, t) {
        return e.__proto__ = t, e
    }, D(e, t)
}

function O(e, t) {
    if (e == null) return {};
    var n, r, i = {},
        a = Object.keys(e);
    for (r = 0; r < a.length; r++) t.indexOf(n = a[r]) >= 0 || (i[n] = e[n]);
    return i
}
var k = {
        BASE: `base`,
        BODY: `body`,
        HEAD: `head`,
        HTML: `html`,
        LINK: `link`,
        META: `meta`,
        NOSCRIPT: `noscript`,
        SCRIPT: `script`,
        STYLE: `style`,
        TITLE: `title`,
        FRAGMENT: `Symbol(react.fragment)`
    },
    A = {
        rel: [`amphtml`, `canonical`, `alternate`]
    },
    ee = {
        type: [`application/ld+json`]
    },
    te = {
        charset: ``,
        name: [`robots`, `description`],
        property: [`og:type`, `og:title`, `og:url`, `og:image`, `og:image:alt`, `og:description`, `twitter:url`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`, `twitter:card`, `twitter:site`]
    },
    j = Object.keys(k).map(function(e) {
        return k[e]
    }),
    M = {
        accesskey: `accessKey`,
        charset: `charSet`,
        class: `className`,
        contenteditable: `contentEditable`,
        contextmenu: `contextMenu`,
        "http-equiv": `httpEquiv`,
        itemprop: `itemProp`,
        tabindex: `tabIndex`
    },
    ne = Object.keys(M).reduce(function(e, t) {
        return e[M[t]] = t, e
    }, {}),
    re = function(e, t) {
        for (var n = e.length - 1; n >= 0; --n) {
            var r = e[n];
            if (Object.prototype.hasOwnProperty.call(r, t)) return r[t]
        }
        return null
    },
    N = function(e) {
        var t = re(e, k.TITLE),
            n = re(e, `titleTemplate`);
        if (Array.isArray(t) && (t = t.join(``)), n && t) return n.replace(/%s/g, function() {
            return t
        });
        var r = re(e, `defaultTitle`);
        return t || r || void 0
    },
    P = function(e) {
        return re(e, `onChangeClientState`) || function() {}
    },
    ie = function(e, t) {
        return t.filter(function(t) {
            return t[e] !== void 0
        }).map(function(t) {
            return t[e]
        }).reduce(function(e, t) {
            return T({}, e, t)
        }, {})
    },
    ae = function(e, t) {
        return t.filter(function(e) {
            return e[k.BASE] !== void 0
        }).map(function(e) {
            return e[k.BASE]
        }).reverse().reduce(function(t, n) {
            if (!t.length)
                for (var r = Object.keys(n), i = 0; i < r.length; i += 1) {
                    var a = r[i].toLowerCase();
                    if (e.indexOf(a) !== -1 && n[a]) return t.concat(n)
                }
            return t
        }, [])
    },
    F = function(e, t, n) {
        var r = {};
        return n.filter(function(t) {
            return !!Array.isArray(t[e]) || (t[e] !== void 0 && console && typeof console.warn == `function` && console.warn(`Helmet: ` + e + ` should be of type "Array". Instead found type "` + typeof t[e] + `"`), !1)
        }).map(function(t) {
            return t[e]
        }).reverse().reduce(function(e, n) {
            var i = {};
            n.filter(function(e) {
                for (var n, a = Object.keys(e), o = 0; o < a.length; o += 1) {
                    var s = a[o],
                        c = s.toLowerCase();
                    t.indexOf(c) === -1 || n === `rel` && e[n].toLowerCase() === `canonical` || c === `rel` && e[c].toLowerCase() === `stylesheet` || (n = c), t.indexOf(s) === -1 || s !== `innerHTML` && s !== `cssText` && s !== `itemprop` || (n = s)
                }
                if (!n || !e[n]) return !1;
                var l = e[n].toLowerCase();
                return r[n] || (r[n] = {}), i[n] || (i[n] = {}), !r[n][l] && (i[n][l] = !0, !0)
            }).reverse().forEach(function(t) {
                return e.push(t)
            });
            for (var a = Object.keys(i), o = 0; o < a.length; o += 1) {
                var s = a[o];
                r[s] = T({}, r[s], i[s])
            }
            return e
        }, []).reverse()
    },
    oe = function(e, t) {
        if (Array.isArray(e) && e.length) {
            for (var n = 0; n < e.length; n += 1)
                if (e[n][t]) return !0
        }
        return !1
    },
    se = function(e) {
        return Array.isArray(e) ? e.join(``) : e
    },
    ce = function(e, t) {
        return Array.isArray(e) ? e.reduce(function(e, n) {
            return function(e, t) {
                for (var n = Object.keys(e), r = 0; r < n.length; r += 1)
                    if (t[n[r]] && t[n[r]].includes(e[n[r]])) return !0;
                return !1
            }(n, t) ? e.priority.push(n) : e.default.push(n), e
        }, {
            priority: [],
            default: []
        }) : {
            default: e
        }
    },
    I = function(e, t) {
        var n;
        return T({}, e, ((n = {})[t] = void 0, n))
    },
    le = [k.NOSCRIPT, k.SCRIPT, k.STYLE],
    ue = function(e, t) {
        return t === void 0 && (t = !0), !1 === t ? String(e) : String(e).replace(/&/g, `&amp;`).replace(/</g, `&lt;`).replace(/>/g, `&gt;`).replace(/"/g, `&quot;`).replace(/'/g, `&#x27;`)
    },
    de = function(e) {
        return Object.keys(e).reduce(function(t, n) {
            var r = e[n] === void 0 ? `` + n : n + `="` + e[n] + `"`;
            return t ? t + ` ` + r : r
        }, ``)
    },
    fe = function(e, t) {
        return t === void 0 && (t = {}), Object.keys(e).reduce(function(t, n) {
            return t[M[n] || n] = e[n], t
        }, t)
    },
    pe = function(e, t) {
        return t.map(function(t, n) {
            var r, i = ((r = {
                key: n
            })[`data-rh`] = !0, r);
            return Object.keys(t).forEach(function(e) {
                var n = M[e] || e;
                n === `innerHTML` || n === `cssText` ? i.dangerouslySetInnerHTML = {
                    __html: t.innerHTML || t.cssText
                } : i[n] = t[e]
            }), b.createElement(e, i)
        })
    },
    me = function(e, t, n) {
        switch (e) {
            case k.TITLE:
                return {
                    toComponent: function() {
                        return n = t.titleAttributes, (r = {
                            key: e = t.title
                        })[`data-rh`] = !0, i = fe(n, r), [b.createElement(k.TITLE, i, e)];
                        var e, n, r, i
                    },
                    toString: function() {
                        return function(e, t, n, r) {
                            var i = de(n),
                                a = se(t);
                            return i ? `<` + e + ` data-rh="true" ` + i + `>` + ue(a, r) + `</` + e + `>` : `<` + e + ` data-rh="true">` + ue(a, r) + `</` + e + `>`
                        }(e, t.title, t.titleAttributes, n)
                    }
                };
            case `bodyAttributes`:
            case `htmlAttributes`:
                return {
                    toComponent: function() {
                        return fe(t)
                    },
                    toString: function() {
                        return de(t)
                    }
                };
            default:
                return {
                    toComponent: function() {
                        return pe(e, t)
                    },
                    toString: function() {
                        return function(e, t, n) {
                            return t.reduce(function(t, r) {
                                var i = Object.keys(r).filter(function(e) {
                                        return !(e === `innerHTML` || e === `cssText`)
                                    }).reduce(function(e, t) {
                                        var i = r[t] === void 0 ? t : t + `="` + ue(r[t], n) + `"`;
                                        return e ? e + ` ` + i : i
                                    }, ``),
                                    a = r.innerHTML || r.cssText || ``,
                                    o = le.indexOf(e) === -1;
                                return t + `<` + e + ` data-rh="true" ` + i + (o ? `/>` : `>` + a + `</` + e + `>`)
                            }, ``)
                        }(e, t, n)
                    }
                }
        }
    },
    he = function(e) {
        var t = e.baseTag,
            n = e.bodyAttributes,
            r = e.encode,
            i = e.htmlAttributes,
            a = e.noscriptTags,
            o = e.styleTags,
            s = e.title,
            c = s === void 0 ? `` : s,
            l = e.titleAttributes,
            u = e.linkTags,
            d = e.metaTags,
            f = e.scriptTags,
            p = {
                toComponent: function() {},
                toString: function() {
                    return ``
                }
            };
        if (e.prioritizeSeoTags) {
            var m = function(e) {
                var t = e.linkTags,
                    n = e.scriptTags,
                    r = e.encode,
                    i = ce(e.metaTags, te),
                    a = ce(t, A),
                    o = ce(n, ee);
                return {
                    priorityMethods: {
                        toComponent: function() {
                            return [].concat(pe(k.META, i.priority), pe(k.LINK, a.priority), pe(k.SCRIPT, o.priority))
                        },
                        toString: function() {
                            return me(k.META, i.priority, r) + ` ` + me(k.LINK, a.priority, r) + ` ` + me(k.SCRIPT, o.priority, r)
                        }
                    },
                    metaTags: i.default,
                    linkTags: a.default,
                    scriptTags: o.default
                }
            }(e);
            p = m.priorityMethods, u = m.linkTags, d = m.metaTags, f = m.scriptTags
        }
        return {
            priority: p,
            base: me(k.BASE, t, r),
            bodyAttributes: me(`bodyAttributes`, n, r),
            htmlAttributes: me(`htmlAttributes`, i, r),
            link: me(k.LINK, u, r),
            meta: me(k.META, d, r),
            noscript: me(k.NOSCRIPT, a, r),
            script: me(k.SCRIPT, f, r),
            style: me(k.STYLE, o, r),
            title: me(k.TITLE, {
                title: c,
                titleAttributes: l
            }, r)
        }
    },
    ge = [],
    _e = function(e, t) {
        var n = this;
        t === void 0 && (t = typeof document < `u`), this.instances = [], this.value = {
            setHelmet: function(e) {
                n.context.helmet = e
            },
            helmetInstances: {
                get: function() {
                    return n.canUseDOM ? ge : n.instances
                },
                add: function(e) {
                    (n.canUseDOM ? ge : n.instances).push(e)
                },
                remove: function(e) {
                    var t = (n.canUseDOM ? ge : n.instances).indexOf(e);
                    (n.canUseDOM ? ge : n.instances).splice(t, 1)
                }
            }
        }, this.context = e, this.canUseDOM = t, t || (e.helmet = he({
            baseTag: [],
            bodyAttributes: {},
            encodeSpecialCharacters: !0,
            htmlAttributes: {},
            linkTags: [],
            metaTags: [],
            noscriptTags: [],
            scriptTags: [],
            styleTags: [],
            title: ``,
            titleAttributes: {}
        }))
    },
    ve = b.createContext({}),
    ye = x.default.shape({
        setHelmet: x.default.func,
        helmetInstances: x.default.shape({
            get: x.default.func,
            add: x.default.func,
            remove: x.default.func
        })
    }),
    be = typeof document < `u`,
    xe = function(e) {
        function t(n) {
            var r;
            return (r = e.call(this, n) || this).helmetData = new _e(r.props.context, t.canUseDOM), r
        }
        return E(t, e), t.prototype.render = function() {
            return b.createElement(ve.Provider, {
                value: this.helmetData.value
            }, this.props.children)
        }, t
    }(b.Component);
xe.canUseDOM = be, xe.propTypes = {
    context: x.default.shape({
        helmet: x.default.shape()
    }),
    children: x.default.node.isRequired
}, xe.defaultProps = {
    context: {}
}, xe.displayName = `HelmetProvider`;
var Se = function(e, t) {
        var n, r = document.head || document.querySelector(k.HEAD),
            i = r.querySelectorAll(e + `[data-rh]`),
            a = [].slice.call(i),
            o = [];
        return t && t.length && t.forEach(function(t) {
            var r = document.createElement(e);
            for (var i in t) Object.prototype.hasOwnProperty.call(t, i) && (i === `innerHTML` ? r.innerHTML = t.innerHTML : i === `cssText` ? r.styleSheet ? r.styleSheet.cssText = t.cssText : r.appendChild(document.createTextNode(t.cssText)) : r.setAttribute(i, t[i] === void 0 ? `` : t[i]));
            r.setAttribute(`data-rh`, `true`), a.some(function(e, t) {
                return n = t, r.isEqualNode(e)
            }) ? a.splice(n, 1) : o.push(r)
        }), a.forEach(function(e) {
            return e.parentNode.removeChild(e)
        }), o.forEach(function(e) {
            return r.appendChild(e)
        }), {
            oldTags: a,
            newTags: o
        }
    },
    Ce = function(e, t) {
        var n = document.getElementsByTagName(e)[0];
        if (n) {
            for (var r = n.getAttribute(`data-rh`), i = r ? r.split(`,`) : [], a = [].concat(i), o = Object.keys(t), s = 0; s < o.length; s += 1) {
                var c = o[s],
                    l = t[c] || ``;
                n.getAttribute(c) !== l && n.setAttribute(c, l), i.indexOf(c) === -1 && i.push(c);
                var u = a.indexOf(c);
                u !== -1 && a.splice(u, 1)
            }
            for (var d = a.length - 1; d >= 0; --d) n.removeAttribute(a[d]);
            i.length === a.length ? n.removeAttribute(`data-rh`) : n.getAttribute(`data-rh`) !== o.join(`,`) && n.setAttribute(`data-rh`, o.join(`,`))
        }
    },
    we = function(e, t) {
        var n = e.baseTag,
            r = e.htmlAttributes,
            i = e.linkTags,
            a = e.metaTags,
            o = e.noscriptTags,
            s = e.onChangeClientState,
            c = e.scriptTags,
            l = e.styleTags,
            u = e.title,
            d = e.titleAttributes;
        Ce(k.BODY, e.bodyAttributes), Ce(k.HTML, r),
            function(e, t) {
                e !== void 0 && document.title !== e && (document.title = se(e)), Ce(k.TITLE, t)
            }(u, d);
        var f = {
                baseTag: Se(k.BASE, n),
                linkTags: Se(k.LINK, i),
                metaTags: Se(k.META, a),
                noscriptTags: Se(k.NOSCRIPT, o),
                scriptTags: Se(k.SCRIPT, c),
                styleTags: Se(k.STYLE, l)
            },
            p = {},
            m = {};
        Object.keys(f).forEach(function(e) {
            var t = f[e],
                n = t.newTags,
                r = t.oldTags;
            n.length && (p[e] = n), r.length && (m[e] = f[e].oldTags)
        }), t && t(), s(e, p, m)
    },
    Te = null,
    Ee = function(e) {
        function t() {
            for (var t, n = arguments.length, r = Array(n), i = 0; i < n; i++) r[i] = arguments[i];
            return (t = e.call.apply(e, [this].concat(r)) || this).rendered = !1, t
        }
        E(t, e);
        var n = t.prototype;
        return n.shouldComponentUpdate = function(e) {
            return !(0, w.default)(e, this.props)
        }, n.componentDidUpdate = function() {
            this.emitChange()
        }, n.componentWillUnmount = function() {
            this.props.context.helmetInstances.remove(this), this.emitChange()
        }, n.emitChange = function() {
            var e, t, n = this.props.context,
                r = n.setHelmet,
                i = null,
                a = (e = n.helmetInstances.get().map(function(e) {
                    var t = T({}, e.props);
                    return delete t.context, t
                }), {
                    baseTag: ae([`href`], e),
                    bodyAttributes: ie(`bodyAttributes`, e),
                    defer: re(e, `defer`),
                    encode: re(e, `encodeSpecialCharacters`),
                    htmlAttributes: ie(`htmlAttributes`, e),
                    linkTags: F(k.LINK, [`rel`, `href`], e),
                    metaTags: F(k.META, [`name`, `charset`, `http-equiv`, `property`, `itemprop`], e),
                    noscriptTags: F(k.NOSCRIPT, [`innerHTML`], e),
                    onChangeClientState: P(e),
                    scriptTags: F(k.SCRIPT, [`src`, `innerHTML`], e),
                    styleTags: F(k.STYLE, [`cssText`], e),
                    title: N(e),
                    titleAttributes: ie(`titleAttributes`, e),
                    prioritizeSeoTags: oe(e, `prioritizeSeoTags`)
                });
            xe.canUseDOM ? (t = a, Te && cancelAnimationFrame(Te), t.defer ? Te = requestAnimationFrame(function() {
                we(t, function() {
                    Te = null
                })
            }) : (we(t), Te = null)) : he && (i = he(a)), r(i)
        }, n.init = function() {
            this.rendered || (this.rendered = !0, this.props.context.helmetInstances.add(this), this.emitChange())
        }, n.render = function() {
            return this.init(), null
        }, t
    }(b.Component);
Ee.propTypes = {
    context: ye.isRequired
}, Ee.displayName = `HelmetDispatcher`;
var De = [`children`],
    Oe = [`children`],
    ke = function(e) {
        function t() {
            return e.apply(this, arguments) || this
        }
        E(t, e);
        var n = t.prototype;
        return n.shouldComponentUpdate = function(e) {
            return !(0, S.default)(I(this.props, `helmetData`), I(e, `helmetData`))
        }, n.mapNestedChildrenToProps = function(e, t) {
            if (!t) return null;
            switch (e.type) {
                case k.SCRIPT:
                case k.NOSCRIPT:
                    return {
                        innerHTML: t
                    };
                case k.STYLE:
                    return {
                        cssText: t
                    };
                default:
                    throw Error(`<` + e.type + ` /> elements are self-closing and can not contain children. Refer to our API for more information.`)
            }
        }, n.flattenArrayTypeChildren = function(e) {
            var t, n = e.child,
                r = e.arrayTypeChildren;
            return T({}, r, ((t = {})[n.type] = [].concat(r[n.type] || [], [T({}, e.newChildProps, this.mapNestedChildrenToProps(n, e.nestedChildren))]), t))
        }, n.mapObjectTypeChildren = function(e) {
            var t, n, r = e.child,
                i = e.newProps,
                a = e.newChildProps,
                o = e.nestedChildren;
            switch (r.type) {
                case k.TITLE:
                    return T({}, i, ((t = {})[r.type] = o, t.titleAttributes = T({}, a), t));
                case k.BODY:
                    return T({}, i, {
                        bodyAttributes: T({}, a)
                    });
                case k.HTML:
                    return T({}, i, {
                        htmlAttributes: T({}, a)
                    });
                default:
                    return T({}, i, ((n = {})[r.type] = T({}, a), n))
            }
        }, n.mapArrayTypeChildrenToProps = function(e, t) {
            var n = T({}, t);
            return Object.keys(e).forEach(function(t) {
                var r;
                n = T({}, n, ((r = {})[t] = e[t], r))
            }), n
        }, n.warnOnInvalidChildren = function(e, t) {
            return (0, C.default)(j.some(function(t) {
                return e.type === t
            }), typeof e.type == `function` ? `You may be attempting to nest <Helmet> components within each other, which is not allowed. Refer to our API for more information.` : `Only elements types ` + j.join(`, `) + ` are allowed. Helmet does not support rendering <` + e.type + `> elements. Refer to our API for more information.`), (0, C.default)(!t || typeof t == `string` || Array.isArray(t) && !t.some(function(e) {
                return typeof e != `string`
            }), `Helmet expects a string as a child of <` + e.type + `>. Did you forget to wrap your children in braces? ( <` + e.type + ">{``}</" + e.type + `> ) Refer to our API for more information.`), !0
        }, n.mapChildrenToProps = function(e, t) {
            var n = this,
                r = {};
            return b.Children.forEach(e, function(e) {
                if (e && e.props) {
                    var i = e.props,
                        a = i.children,
                        o = O(i, De),
                        s = Object.keys(o).reduce(function(e, t) {
                            return e[ne[t] || t] = o[t], e
                        }, {}),
                        c = e.type;
                    switch (typeof c == `symbol` ? c = c.toString() : n.warnOnInvalidChildren(e, a), c) {
                        case k.FRAGMENT:
                            t = n.mapChildrenToProps(a, t);
                            break;
                        case k.LINK:
                        case k.META:
                        case k.NOSCRIPT:
                        case k.SCRIPT:
                        case k.STYLE:
                            r = n.flattenArrayTypeChildren({
                                child: e,
                                arrayTypeChildren: r,
                                newChildProps: s,
                                nestedChildren: a
                            });
                            break;
                        default:
                            t = n.mapObjectTypeChildren({
                                child: e,
                                newProps: t,
                                newChildProps: s,
                                nestedChildren: a
                            })
                    }
                }
            }), this.mapArrayTypeChildrenToProps(r, t)
        }, n.render = function() {
            var e = this.props,
                t = e.children,
                n = O(e, Oe),
                r = T({}, n),
                i = n.helmetData;
            return t && (r = this.mapChildrenToProps(t, r)), !i || i instanceof _e || (i = new _e(i.context, i.instances)), i ? b.createElement(Ee, T({}, r, {
                context: i.value,
                helmetData: void 0
            })) : b.createElement(ve.Consumer, null, function(e) {
                return b.createElement(Ee, T({}, r, {
                    context: e
                }))
            })
        }, t
    }(b.Component);
ke.propTypes = {
    base: x.default.object,
    bodyAttributes: x.default.object,
    children: x.default.oneOfType([x.default.arrayOf(x.default.node), x.default.node]),
    defaultTitle: x.default.string,
    defer: x.default.bool,
    encodeSpecialCharacters: x.default.bool,
    htmlAttributes: x.default.object,
    link: x.default.arrayOf(x.default.object),
    meta: x.default.arrayOf(x.default.object),
    noscript: x.default.arrayOf(x.default.object),
    onChangeClientState: x.default.func,
    script: x.default.arrayOf(x.default.object),
    style: x.default.arrayOf(x.default.object),
    title: x.default.string,
    titleAttributes: x.default.object,
    titleTemplate: x.default.string,
    prioritizeSeoTags: x.default.bool,
    helmetData: x.default.object
}, ke.defaultProps = {
    defer: !0,
    encodeSpecialCharacters: !0,
    prioritizeSeoTags: !1
}, ke.displayName = `Helmet`;
var Ae = o((e => {
        function t(e, t) {
            var n = e.length;
            e.push(t);
            a: for (; 0 < n;) {
                var r = n - 1 >>> 1,
                    a = e[r];
                if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
                else break a
            }
        }

        function n(e) {
            return e.length === 0 ? null : e[0]
        }

        function r(e) {
            if (e.length === 0) return null;
            var t = e[0],
                n = e.pop();
            if (n !== t) {
                e[0] = n;
                a: for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
                    var s = 2 * (r + 1) - 1,
                        c = e[s],
                        l = s + 1,
                        u = e[l];
                    if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
                    else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
                    else break a
                }
            }
            return t
        }

        function i(e, t) {
            var n = e.sortIndex - t.sortIndex;
            return n === 0 ? e.id - t.id : n
        }
        if (typeof performance == `object` && typeof performance.now == `function`) {
            var a = performance;
            e.unstable_now = function() {
                return a.now()
            }
        } else {
            var o = Date,
                s = o.now();
            e.unstable_now = function() {
                return o.now() - s
            }
        }
        var c = [],
            l = [],
            u = 1,
            d = null,
            f = 3,
            p = !1,
            m = !1,
            h = !1,
            g = typeof setTimeout == `function` ? setTimeout : null,
            _ = typeof clearTimeout == `function` ? clearTimeout : null,
            v = typeof setImmediate < `u` ? setImmediate : null;
        typeof navigator < `u` && navigator.scheduling !== void 0 && navigator.scheduling.isInputPending !== void 0 && navigator.scheduling.isInputPending.bind(navigator.scheduling);

        function y(e) {
            for (var i = n(l); i !== null;) {
                if (i.callback === null) r(l);
                else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
                else break;
                i = n(l)
            }
        }

        function b(e) {
            if (h = !1, y(e), !m)
                if (n(c) !== null) m = !0, te(x);
                else {
                    var t = n(l);
                    t !== null && j(b, t.startTime - e)
                }
        }

        function x(t, i) {
            m = !1, h && (h = !1, _(w), w = -1), p = !0;
            var a = f;
            try {
                for (y(i), d = n(c); d !== null && (!(d.expirationTime > i) || t && !D());) {
                    var o = d.callback;
                    if (typeof o == `function`) {
                        d.callback = null, f = d.priorityLevel;
                        var s = o(d.expirationTime <= i);
                        i = e.unstable_now(), typeof s == `function` ? d.callback = s : d === n(c) && r(c), y(i)
                    } else r(c);
                    d = n(c)
                }
                if (d !== null) var u = !0;
                else {
                    var g = n(l);
                    g !== null && j(b, g.startTime - i), u = !1
                }
                return u
            } finally {
                d = null, f = a, p = !1
            }
        }
        var S = !1,
            C = null,
            w = -1,
            T = 5,
            E = -1;

        function D() {
            return !(e.unstable_now() - E < T)
        }

        function O() {
            if (C !== null) {
                var t = e.unstable_now();
                E = t;
                var n = !0;
                try {
                    n = C(!0, t)
                } finally {
                    n ? k() : (S = !1, C = null)
                }
            } else S = !1
        }
        var k;
        if (typeof v == `function`) k = function() {
            v(O)
        };
        else if (typeof MessageChannel < `u`) {
            var A = new MessageChannel,
                ee = A.port2;
            A.port1.onmessage = O, k = function() {
                ee.postMessage(null)
            }
        } else k = function() {
            g(O, 0)
        };

        function te(e) {
            C = e, S || (S = !0, k())
        }

        function j(t, n) {
            w = g(function() {
                t(e.unstable_now())
            }, n)
        }
        e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
            e.callback = null
        }, e.unstable_continueExecution = function() {
            m || p || (m = !0, te(x))
        }, e.unstable_forceFrameRate = function(e) {
            0 > e || 125 < e ? console.error(`forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported`) : T = 0 < e ? Math.floor(1e3 / e) : 5
        }, e.unstable_getCurrentPriorityLevel = function() {
            return f
        }, e.unstable_getFirstCallbackNode = function() {
            return n(c)
        }, e.unstable_next = function(e) {
            switch (f) {
                case 1:
                case 2:
                case 3:
                    var t = 3;
                    break;
                default:
                    t = f
            }
            var n = f;
            f = t;
            try {
                return e()
            } finally {
                f = n
            }
        }, e.unstable_pauseExecution = function() {}, e.unstable_requestPaint = function() {}, e.unstable_runWithPriority = function(e, t) {
            switch (e) {
                case 1:
                case 2:
                case 3:
                case 4:
                case 5:
                    break;
                default:
                    e = 3
            }
            var n = f;
            f = e;
            try {
                return t()
            } finally {
                f = n
            }
        }, e.unstable_scheduleCallback = function(r, i, a) {
            var o = e.unstable_now();
            switch (typeof a == `object` && a ? (a = a.delay, a = typeof a == `number` && 0 < a ? o + a : o) : a = o, r) {
                case 1:
                    var s = -1;
                    break;
                case 2:
                    s = 250;
                    break;
                case 5:
                    s = 1073741823;
                    break;
                case 4:
                    s = 1e4;
                    break;
                default:
                    s = 5e3
            }
            return s = a + s, r = {
                id: u++,
                callback: i,
                priorityLevel: r,
                startTime: a,
                expirationTime: s,
                sortIndex: -1
            }, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (_(w), w = -1) : h = !0, j(b, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, te(x))), r
        }, e.unstable_shouldYield = D, e.unstable_wrapCallback = function(e) {
            var t = f;
            return function() {
                var n = f;
                f = t;
                try {
                    return e.apply(this, arguments)
                } finally {
                    f = n
                }
            }
        }
    })),
    je = o(((e, t) => {
        t.exports = Ae()
    })),
    Me = o((e => {
        var t = u(),
            n = je();

        function r(e) {
            for (var t = `https://reactjs.org/docs/error-decoder.html?invariant=` + e, n = 1; n < arguments.length; n++) t += `&args[]=` + encodeURIComponent(arguments[n]);
            return `Minified React error #` + e + `; visit ` + t + ` for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`
        }
        var i = new Set,
            a = {};

        function o(e, t) {
            s(e, t), s(e + `Capture`, t)
        }

        function s(e, t) {
            for (a[e] = t, e = 0; e < t.length; e++) i.add(t[e])
        }
        var c = !(typeof window > `u` || window.document === void 0 || window.document.createElement === void 0),
            l = Object.prototype.hasOwnProperty,
            d = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,
            f = {},
            p = {};

        function m(e) {
            return l.call(p, e) ? !0 : l.call(f, e) ? !1 : d.test(e) ? p[e] = !0 : (f[e] = !0, !1)
        }

        function h(e, t, n, r) {
            if (n !== null && n.type === 0) return !1;
            switch (typeof t) {
                case `function`:
                case `symbol`:
                    return !0;
                case `boolean`:
                    return r ? !1 : n === null ? (e = e.toLowerCase().slice(0, 5), e !== `data-` && e !== `aria-`) : !n.acceptsBooleans;
                default:
                    return !1
            }
        }

        function g(e, t, n, r) {
            if (t == null || h(e, t, n, r)) return !0;
            if (r) return !1;
            if (n !== null) switch (n.type) {
                case 3:
                    return !t;
                case 4:
                    return !1 === t;
                case 5:
                    return isNaN(t);
                case 6:
                    return isNaN(t) || 1 > t
            }
            return !1
        }

        function _(e, t, n, r, i, a, o) {
            this.acceptsBooleans = t === 2 || t === 3 || t === 4, this.attributeName = r, this.attributeNamespace = i, this.mustUseProperty = n, this.propertyName = e, this.type = t, this.sanitizeURL = a, this.removeEmptyString = o
        }
        var v = {};
        `children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style`.split(` `).forEach(function(e) {
            v[e] = new _(e, 0, !1, e, null, !1, !1)
        }), [
            [`acceptCharset`, `accept-charset`],
            [`className`, `class`],
            [`htmlFor`, `for`],
            [`httpEquiv`, `http-equiv`]
        ].forEach(function(e) {
            var t = e[0];
            v[t] = new _(t, 1, !1, e[1], null, !1, !1)
        }), [`contentEditable`, `draggable`, `spellCheck`, `value`].forEach(function(e) {
            v[e] = new _(e, 2, !1, e.toLowerCase(), null, !1, !1)
        }), [`autoReverse`, `externalResourcesRequired`, `focusable`, `preserveAlpha`].forEach(function(e) {
            v[e] = new _(e, 2, !1, e, null, !1, !1)
        }), `allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope`.split(` `).forEach(function(e) {
            v[e] = new _(e, 3, !1, e.toLowerCase(), null, !1, !1)
        }), [`checked`, `multiple`, `muted`, `selected`].forEach(function(e) {
            v[e] = new _(e, 3, !0, e, null, !1, !1)
        }), [`capture`, `download`].forEach(function(e) {
            v[e] = new _(e, 4, !1, e, null, !1, !1)
        }), [`cols`, `rows`, `size`, `span`].forEach(function(e) {
            v[e] = new _(e, 6, !1, e, null, !1, !1)
        }), [`rowSpan`, `start`].forEach(function(e) {
            v[e] = new _(e, 5, !1, e.toLowerCase(), null, !1, !1)
        });
        var y = /[\-:]([a-z])/g;

        function b(e) {
            return e[1].toUpperCase()
        }
        `accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height`.split(` `).forEach(function(e) {
            var t = e.replace(y, b);
            v[t] = new _(t, 1, !1, e, null, !1, !1)
        }), `xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type`.split(` `).forEach(function(e) {
            var t = e.replace(y, b);
            v[t] = new _(t, 1, !1, e, `http://www.w3.org/1999/xlink`, !1, !1)
        }), [`xml:base`, `xml:lang`, `xml:space`].forEach(function(e) {
            var t = e.replace(y, b);
            v[t] = new _(t, 1, !1, e, `http://www.w3.org/XML/1998/namespace`, !1, !1)
        }), [`tabIndex`, `crossOrigin`].forEach(function(e) {
            v[e] = new _(e, 1, !1, e.toLowerCase(), null, !1, !1)
        }), v.xlinkHref = new _(`xlinkHref`, 1, !1, `xlink:href`, `http://www.w3.org/1999/xlink`, !0, !1), [`src`, `href`, `action`, `formAction`].forEach(function(e) {
            v[e] = new _(e, 1, !1, e.toLowerCase(), null, !0, !0)
        });

        function x(e, t, n, r) {
            var i = v.hasOwnProperty(t) ? v[t] : null;
            (i === null ? r || !(2 < t.length) || t[0] !== `o` && t[0] !== `O` || t[1] !== `n` && t[1] !== `N` : i.type !== 0) && (g(t, n, i, r) && (n = null), r || i === null ? m(t) && (n === null ? e.removeAttribute(t) : e.setAttribute(t, `` + n)) : i.mustUseProperty ? e[i.propertyName] = n === null ? i.type !== 3 && `` : n : (t = i.attributeName, r = i.attributeNamespace, n === null ? e.removeAttribute(t) : (i = i.type, n = i === 3 || i === 4 && !0 === n ? `` : `` + n, r ? e.setAttributeNS(r, t, n) : e.setAttribute(t, n))))
        }
        var S = t.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,
            C = Symbol.for(`react.element`),
            w = Symbol.for(`react.portal`),
            T = Symbol.for(`react.fragment`),
            E = Symbol.for(`react.strict_mode`),
            D = Symbol.for(`react.profiler`),
            O = Symbol.for(`react.provider`),
            k = Symbol.for(`react.context`),
            A = Symbol.for(`react.forward_ref`),
            ee = Symbol.for(`react.suspense`),
            te = Symbol.for(`react.suspense_list`),
            j = Symbol.for(`react.memo`),
            M = Symbol.for(`react.lazy`),
            ne = Symbol.for(`react.offscreen`),
            re = Symbol.iterator;

        function N(e) {
            return typeof e != `object` || !e ? null : (e = re && e[re] || e[`@@iterator`], typeof e == `function` ? e : null)
        }
        var P = Object.assign,
            ie;

        function ae(e) {
            if (ie === void 0) try {
                throw Error()
            } catch (e) {
                var t = e.stack.trim().match(/\n( *(at )?)/);
                ie = t && t[1] || ``
            }
            return `
` + ie + e
        }
        var F = !1;

        function oe(e, t) {
            if (!e || F) return ``;
            F = !0;
            var n = Error.prepareStackTrace;
            Error.prepareStackTrace = void 0;
            try {
                if (t)
                    if (t = function() {
                            throw Error()
                        }, Object.defineProperty(t.prototype, "props", {
                            set: function() {
                                throw Error()
                            }
                        }), typeof Reflect == `object` && Reflect.construct) {
                        try {
                            Reflect.construct(t, [])
                        } catch (e) {
                            var r = e
                        }
                        Reflect.construct(e, [], t)
                    } else {
                        try {
                            t.call()
                        } catch (e) {
                            r = e
                        }
                        e.call(t.prototype)
                    }
                else {
                    try {
                        throw Error()
                    } catch (e) {
                        r = e
                    }
                    e()
                }
            } catch (t) {
                if (t && r && typeof t.stack == `string`) {
                    for (var i = t.stack.split(`
`), a = r.stack.split(`
`), o = i.length - 1, s = a.length - 1; 1 <= o && 0 <= s && i[o] !== a[s];) s--;
                    for (; 1 <= o && 0 <= s; o--, s--)
                        if (i[o] !== a[s]) {
                            if (o !== 1 || s !== 1)
                                do
                                    if (o--, s--, 0 > s || i[o] !== a[s]) {
                                        var c = `
` + i[o].replace(` at new `, ` at `);
                                        return e.displayName && c.includes(`<anonymous>`) && (c = c.replace(`<anonymous>`, e.displayName)), c
                                    }
                            while (1 <= o && 0 <= s);
                            break
                        }
                }
            } finally {
                F = !1, Error.prepareStackTrace = n
            }
            return (e = e ? e.displayName || e.name : ``) ? ae(e) : ``
        }

        function se(e) {
            switch (e.tag) {
                case 5:
                    return ae(e.type);
                case 16:
                    return ae(`Lazy`);
                case 13:
                    return ae(`Suspense`);
                case 19:
                    return ae(`SuspenseList`);
                case 0:
                case 2:
                case 15:
                    return e = oe(e.type, !1), e;
                case 11:
                    return e = oe(e.type.render, !1), e;
                case 1:
                    return e = oe(e.type, !0), e;
                default:
                    return ``
            }
        }

        function ce(e) {
            if (e == null) return null;
            if (typeof e == `function`) return e.displayName || e.name || null;
            if (typeof e == `string`) return e;
            switch (e) {
                case T:
                    return `Fragment`;
                case w:
                    return `Portal`;
                case D:
                    return `Profiler`;
                case E:
                    return `StrictMode`;
                case ee:
                    return `Suspense`;
                case te:
                    return `SuspenseList`
            }
            if (typeof e == `object`) switch (e.$$typeof) {
                case k:
                    return (e.displayName || `Context`) + `.Consumer`;
                case O:
                    return (e._context.displayName || `Context`) + `.Provider`;
                case A:
                    var t = e.render;
                    return e = e.displayName, e || = (e = t.displayName || t.name || ``, e === `` ? `ForwardRef` : `ForwardRef(` + e + `)`), e;
                case j:
                    return t = e.displayName || null, t === null ? ce(e.type) || `Memo` : t;
                case M:
                    t = e._payload, e = e._init;
                    try {
                        return ce(e(t))
                    } catch {}
            }
            return null
        }

        function I(e) {
            var t = e.type;
            switch (e.tag) {
                case 24:
                    return `Cache`;
                case 9:
                    return (t.displayName || `Context`) + `.Consumer`;
                case 10:
                    return (t._context.displayName || `Context`) + `.Provider`;
                case 18:
                    return `DehydratedFragment`;
                case 11:
                    return e = t.render, e = e.displayName || e.name || ``, t.displayName || (e === `` ? `ForwardRef` : `ForwardRef(` + e + `)`);
                case 7:
                    return `Fragment`;
                case 5:
                    return t;
                case 4:
                    return `Portal`;
                case 3:
                    return `Root`;
                case 6:
                    return `Text`;
                case 16:
                    return ce(t);
                case 8:
                    return t === E ? `StrictMode` : `Mode`;
                case 22:
                    return `Offscreen`;
                case 12:
                    return `Profiler`;
                case 21:
                    return `Scope`;
                case 13:
                    return `Suspense`;
                case 19:
                    return `SuspenseList`;
                case 25:
                    return `TracingMarker`;
                case 1:
                case 0:
                case 17:
                case 2:
                case 14:
                case 15:
                    if (typeof t == `function`) return t.displayName || t.name || null;
                    if (typeof t == `string`) return t
            }
            return null
        }

        function le(e) {
            switch (typeof e) {
                case `boolean`:
                case `number`:
                case `string`:
                case `undefined`:
                    return e;
                case `object`:
                    return e;
                default:
                    return ``
            }
        }

        function ue(e) {
            var t = e.type;
            return (e = e.nodeName) && e.toLowerCase() === `input` && (t === `checkbox` || t === `radio`)
        }

        function de(e) {
            var t = ue(e) ? `checked` : `value`,
                n = Object.getOwnPropertyDescriptor(e.constructor.prototype, t),
                r = `` + e[t];
            if (!e.hasOwnProperty(t) && n !== void 0 && typeof n.get == `function` && typeof n.set == `function`) {
                var i = n.get,
                    a = n.set;
                return Object.defineProperty(e, t, {
                    configurable: !0,
                    get: function() {
                        return i.call(this)
                    },
                    set: function(e) {
                        r = `` + e, a.call(this, e)
                    }
                }), Object.defineProperty(e, t, {
                    enumerable: n.enumerable
                }), {
                    getValue: function() {
                        return r
                    },
                    setValue: function(e) {
                        r = `` + e
                    },
                    stopTracking: function() {
                        e._valueTracker = null, delete e[t]
                    }
                }
            }
        }

        function fe(e) {
            e._valueTracker || = de(e)
        }

        function pe(e) {
            if (!e) return !1;
            var t = e._valueTracker;
            if (!t) return !0;
            var n = t.getValue(),
                r = ``;
            return e && (r = ue(e) ? e.checked ? `true` : `false` : e.value), e = r, e === n ? !1 : (t.setValue(e), !0)
        }

        function me(e) {
            if (e || = typeof document < `u` ? document : void 0, e === void 0) return null;
            try {
                return e.activeElement || e.body
            } catch {
                return e.body
            }
        }

        function he(e, t) {
            var n = t.checked;
            return P({}, t, {
                defaultChecked: void 0,
                defaultValue: void 0,
                value: void 0,
                checked: n ? ? e._wrapperState.initialChecked
            })
        }

        function ge(e, t) {
            var n = t.defaultValue == null ? `` : t.defaultValue,
                r = t.checked == null ? t.defaultChecked : t.checked;
            n = le(t.value == null ? n : t.value), e._wrapperState = {
                initialChecked: r,
                initialValue: n,
                controlled: t.type === `checkbox` || t.type === `radio` ? t.checked != null : t.value != null
            }
        }

        function _e(e, t) {
            t = t.checked, t != null && x(e, `checked`, t, !1)
        }

        function ve(e, t) {
            _e(e, t);
            var n = le(t.value),
                r = t.type;
            if (n != null) r === `number` ? (n === 0 && e.value === `` || e.value != n) && (e.value = `` + n) : e.value !== `` + n && (e.value = `` + n);
            else if (r === `submit` || r === `reset`) {
                e.removeAttribute(`value`);
                return
            }
            t.hasOwnProperty(`value`) ? be(e, t.type, n) : t.hasOwnProperty(`defaultValue`) && be(e, t.type, le(t.defaultValue)), t.checked == null && t.defaultChecked != null && (e.defaultChecked = !!t.defaultChecked)
        }

        function ye(e, t, n) {
            if (t.hasOwnProperty(`value`) || t.hasOwnProperty(`defaultValue`)) {
                var r = t.type;
                if (!(r !== `submit` && r !== `reset` || t.value !== void 0 && t.value !== null)) return;
                t = `` + e._wrapperState.initialValue, n || t === e.value || (e.value = t), e.defaultValue = t
            }
            n = e.name, n !== `` && (e.name = ``), e.defaultChecked = !!e._wrapperState.initialChecked, n !== `` && (e.name = n)
        }

        function be(e, t, n) {
            (t !== `number` || me(e.ownerDocument) !== e) && (n == null ? e.defaultValue = `` + e._wrapperState.initialValue : e.defaultValue !== `` + n && (e.defaultValue = `` + n))
        }
        var xe = Array.isArray;

        function Se(e, t, n, r) {
            if (e = e.options, t) {
                t = {};
                for (var i = 0; i < n.length; i++) t[`$` + n[i]] = !0;
                for (n = 0; n < e.length; n++) i = t.hasOwnProperty(`$` + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0)
            } else {
                for (n = `` + le(n), t = null, i = 0; i < e.length; i++) {
                    if (e[i].value === n) {
                        e[i].selected = !0, r && (e[i].defaultSelected = !0);
                        return
                    }
                    t !== null || e[i].disabled || (t = e[i])
                }
                t !== null && (t.selected = !0)
            }
        }

        function Ce(e, t) {
            if (t.dangerouslySetInnerHTML != null) throw Error(r(91));
            return P({}, t, {
                value: void 0,
                defaultValue: void 0,
                children: `` + e._wrapperState.initialValue
            })
        }

        function we(e, t) {
            var n = t.value;
            if (n == null) {
                if (n = t.children, t = t.defaultValue, n != null) {
                    if (t != null) throw Error(r(92));
                    if (xe(n)) {
                        if (1 < n.length) throw Error(r(93));
                        n = n[0]
                    }
                    t = n
                }
                t ? ? = ``, n = t
            }
            e._wrapperState = {
                initialValue: le(n)
            }
        }

        function Te(e, t) {
            var n = le(t.value),
                r = le(t.defaultValue);
            n != null && (n = `` + n, n !== e.value && (e.value = n), t.defaultValue == null && e.defaultValue !== n && (e.defaultValue = n)), r != null && (e.defaultValue = `` + r)
        }

        function Ee(e) {
            var t = e.textContent;
            t === e._wrapperState.initialValue && t !== `` && t !== null && (e.value = t)
        }

        function De(e) {
            switch (e) {
                case `svg`:
                    return `http://www.w3.org/2000/svg`;
                case `math`:
                    return `http://www.w3.org/1998/Math/MathML`;
                default:
                    return `http://www.w3.org/1999/xhtml`
            }
        }

        function Oe(e, t) {
            return e == null || e === `http://www.w3.org/1999/xhtml` ? De(t) : e === `http://www.w3.org/2000/svg` && t === `foreignObject` ? `http://www.w3.org/1999/xhtml` : e
        }
        var ke, Ae = function(e) {
            return typeof MSApp < `u` && MSApp.execUnsafeLocalFunction ? function(t, n, r, i) {
                MSApp.execUnsafeLocalFunction(function() {
                    return e(t, n, r, i)
                })
            } : e
        }(function(e, t) {
            if (e.namespaceURI !== `http://www.w3.org/2000/svg` || `innerHTML` in e) e.innerHTML = t;
            else {
                for (ke || = document.createElement(`div`), ke.innerHTML = `<svg>` + t.valueOf().toString() + `</svg>`, t = ke.firstChild; e.firstChild;) e.removeChild(e.firstChild);
                for (; t.firstChild;) e.appendChild(t.firstChild)
            }
        });

        function Me(e, t) {
            if (t) {
                var n = e.firstChild;
                if (n && n === e.lastChild && n.nodeType === 3) {
                    n.nodeValue = t;
                    return
                }
            }
            e.textContent = t
        }
        var Ne = {
                animationIterationCount: !0,
                aspectRatio: !0,
                borderImageOutset: !0,
                borderImageSlice: !0,
                borderImageWidth: !0,
                boxFlex: !0,
                boxFlexGroup: !0,
                boxOrdinalGroup: !0,
                columnCount: !0,
                columns: !0,
                flex: !0,
                flexGrow: !0,
                flexPositive: !0,
                flexShrink: !0,
                flexNegative: !0,
                flexOrder: !0,
                gridArea: !0,
                gridRow: !0,
                gridRowEnd: !0,
                gridRowSpan: !0,
                gridRowStart: !0,
                gridColumn: !0,
                gridColumnEnd: !0,
                gridColumnSpan: !0,
                gridColumnStart: !0,
                fontWeight: !0,
                lineClamp: !0,
                lineHeight: !0,
                opacity: !0,
                order: !0,
                orphans: !0,
                tabSize: !0,
                widows: !0,
                zIndex: !0,
                zoom: !0,
                fillOpacity: !0,
                floodOpacity: !0,
                stopOpacity: !0,
                strokeDasharray: !0,
                strokeDashoffset: !0,
                strokeMiterlimit: !0,
                strokeOpacity: !0,
                strokeWidth: !0
            },
            Pe = [`Webkit`, `ms`, `Moz`, `O`];
        Object.keys(Ne).forEach(function(e) {
            Pe.forEach(function(t) {
                t = t + e.charAt(0).toUpperCase() + e.substring(1), Ne[t] = Ne[e]
            })
        });

        function Fe(e, t, n) {
            return t == null || typeof t == `boolean` || t === `` ? `` : n || typeof t != `number` || t === 0 || Ne.hasOwnProperty(e) && Ne[e] ? (`` + t).trim() : t + `px`
        }

        function Ie(e, t) {
            for (var n in e = e.style, t)
                if (t.hasOwnProperty(n)) {
                    var r = n.indexOf(`--`) === 0,
                        i = Fe(n, t[n], r);
                    n === `float` && (n = `cssFloat`), r ? e.setProperty(n, i) : e[n] = i
                }
        }
        var Le = P({
            menuitem: !0
        }, {
            area: !0,
            base: !0,
            br: !0,
            col: !0,
            embed: !0,
            hr: !0,
            img: !0,
            input: !0,
            keygen: !0,
            link: !0,
            meta: !0,
            param: !0,
            source: !0,
            track: !0,
            wbr: !0
        });

        function Re(e, t) {
            if (t) {
                if (Le[e] && (t.children != null || t.dangerouslySetInnerHTML != null)) throw Error(r(137, e));
                if (t.dangerouslySetInnerHTML != null) {
                    if (t.children != null) throw Error(r(60));
                    if (typeof t.dangerouslySetInnerHTML != `object` || !(`__html` in t.dangerouslySetInnerHTML)) throw Error(r(61))
                }
                if (t.style != null && typeof t.style != `object`) throw Error(r(62))
            }
        }

        function L(e, t) {
            if (e.indexOf(`-`) === -1) return typeof t.is == `string`;
            switch (e) {
                case `annotation-xml`:
                case `color-profile`:
                case `font-face`:
                case `font-face-src`:
                case `font-face-uri`:
                case `font-face-format`:
                case `font-face-name`:
                case `missing-glyph`:
                    return !1;
                default:
                    return !0
            }
        }
        var ze = null;

        function Be(e) {
            return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e
        }
        var Ve = null,
            He = null,
            Ue = null;

        function We(e) {
            if (e = Hi(e)) {
                if (typeof Ve != `function`) throw Error(r(280));
                var t = e.stateNode;
                t && (t = Wi(t), Ve(e.stateNode, e.type, t))
            }
        }

        function Ge(e) {
            He ? Ue ? Ue.push(e) : Ue = [e] : He = e
        }

        function R() {
            if (He) {
                var e = He,
                    t = Ue;
                if (Ue = He = null, We(e), t)
                    for (e = 0; e < t.length; e++) We(t[e])
            }
        }

        function Ke(e, t) {
            return e(t)
        }

        function qe() {}
        var Je = !1;

        function Ye(e, t, n) {
            if (Je) return e(t, n);
            Je = !0;
            try {
                return Ke(e, t, n)
            } finally {
                Je = !1, (He !== null || Ue !== null) && (qe(), R())
            }
        }

        function Xe(e, t) {
            var n = e.stateNode;
            if (n === null) return null;
            var i = Wi(n);
            if (i === null) return null;
            n = i[t];
            a: switch (t) {
                case `onClick`:
                case `onClickCapture`:
                case `onDoubleClick`:
                case `onDoubleClickCapture`:
                case `onMouseDown`:
                case `onMouseDownCapture`:
                case `onMouseMove`:
                case `onMouseMoveCapture`:
                case `onMouseUp`:
                case `onMouseUpCapture`:
                case `onMouseEnter`:
                    (i = !i.disabled) || (e = e.type, i = !(e === `button` || e === `input` || e === `select` || e === `textarea`)), e = !i;
                    break a;
                default:
                    e = !1
            }
            if (e) return null;
            if (n && typeof n != `function`) throw Error(r(231, t, typeof n));
            return n
        }
        var Ze = !1;
        if (c) try {
            var Qe = {};
            Object.defineProperty(Qe, "passive", {
                get: function() {
                    Ze = !0
                }
            }), window.addEventListener(`test`, Qe, Qe), window.removeEventListener(`test`, Qe, Qe)
        } catch {
            Ze = !1
        }

        function $e(e, t, n, r, i, a, o, s, c) {
            var l = Array.prototype.slice.call(arguments, 3);
            try {
                t.apply(n, l)
            } catch (e) {
                this.onError(e)
            }
        }
        var et = !1,
            tt = null,
            nt = !1,
            rt = null,
            it = {
                onError: function(e) {
                    et = !0, tt = e
                }
            };

        function at(e, t, n, r, i, a, o, s, c) {
            et = !1, tt = null, $e.apply(it, arguments)
        }

        function ot(e, t, n, i, a, o, s, c, l) {
            if (at.apply(this, arguments), et) {
                if (et) {
                    var u = tt;
                    et = !1, tt = null
                } else throw Error(r(198));
                nt || (nt = !0, rt = u)
            }
        }

        function st(e) {
            var t = e,
                n = e;
            if (e.alternate)
                for (; t.return;) t = t.return;
            else {
                e = t;
                do t = e, t.flags & 4098 && (n = t.return), e = t.return; while (e)
            }
            return t.tag === 3 ? n : null
        }

        function ct(e) {
            if (e.tag === 13) {
                var t = e.memoizedState;
                if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated
            }
            return null
        }

        function lt(e) {
            if (st(e) !== e) throw Error(r(188))
        }

        function ut(e) {
            var t = e.alternate;
            if (!t) {
                if (t = st(e), t === null) throw Error(r(188));
                return t === e ? e : null
            }
            for (var n = e, i = t;;) {
                var a = n.return;
                if (a === null) break;
                var o = a.alternate;
                if (o === null) {
                    if (i = a.return, i !== null) {
                        n = i;
                        continue
                    }
                    break
                }
                if (a.child === o.child) {
                    for (o = a.child; o;) {
                        if (o === n) return lt(a), e;
                        if (o === i) return lt(a), t;
                        o = o.sibling
                    }
                    throw Error(r(188))
                }
                if (n.return !== i.return) n = a, i = o;
                else {
                    for (var s = !1, c = a.child; c;) {
                        if (c === n) {
                            s = !0, n = a, i = o;
                            break
                        }
                        if (c === i) {
                            s = !0, i = a, n = o;
                            break
                        }
                        c = c.sibling
                    }
                    if (!s) {
                        for (c = o.child; c;) {
                            if (c === n) {
                                s = !0, n = o, i = a;
                                break
                            }
                            if (c === i) {
                                s = !0, i = o, n = a;
                                break
                            }
                            c = c.sibling
                        }
                        if (!s) throw Error(r(189))
                    }
                }
                if (n.alternate !== i) throw Error(r(190))
            }
            if (n.tag !== 3) throw Error(r(188));
            return n.stateNode.current === n ? e : t
        }

        function dt(e) {
            return e = ut(e), e === null ? null : ft(e)
        }

        function ft(e) {
            if (e.tag === 5 || e.tag === 6) return e;
            for (e = e.child; e !== null;) {
                var t = ft(e);
                if (t !== null) return t;
                e = e.sibling
            }
            return null
        }
        var pt = n.unstable_scheduleCallback,
            mt = n.unstable_cancelCallback,
            ht = n.unstable_shouldYield,
            gt = n.unstable_requestPaint,
            _t = n.unstable_now,
            vt = n.unstable_getCurrentPriorityLevel,
            yt = n.unstable_ImmediatePriority,
            bt = n.unstable_UserBlockingPriority,
            xt = n.unstable_NormalPriority,
            St = n.unstable_LowPriority,
            Ct = n.unstable_IdlePriority,
            wt = null,
            Tt = null;

        function Et(e) {
            if (Tt && typeof Tt.onCommitFiberRoot == `function`) try {
                Tt.onCommitFiberRoot(wt, e, void 0, (e.current.flags & 128) == 128)
            } catch {}
        }
        var Dt = Math.clz32 ? Math.clz32 : At,
            Ot = Math.log,
            kt = Math.LN2;

        function At(e) {
            return e >>>= 0, e === 0 ? 32 : 31 - (Ot(e) / kt | 0) | 0
        }
        var jt = 64,
            Mt = 4194304;

        function Nt(e) {
            switch (e & -e) {
                case 1:
                    return 1;
                case 2:
                    return 2;
                case 4:
                    return 4;
                case 8:
                    return 8;
                case 16:
                    return 16;
                case 32:
                    return 32;
                case 64:
                case 128:
                case 256:
                case 512:
                case 1024:
                case 2048:
                case 4096:
                case 8192:
                case 16384:
                case 32768:
                case 65536:
                case 131072:
                case 262144:
                case 524288:
                case 1048576:
                case 2097152:
                    return e & 4194240;
                case 4194304:
                case 8388608:
                case 16777216:
                case 33554432:
                case 67108864:
                    return e & 130023424;
                case 134217728:
                    return 134217728;
                case 268435456:
                    return 268435456;
                case 536870912:
                    return 536870912;
                case 1073741824:
                    return 1073741824;
                default:
                    return e
            }
        }

        function Pt(e, t) {
            var n = e.pendingLanes;
            if (n === 0) return 0;
            var r = 0,
                i = e.suspendedLanes,
                a = e.pingedLanes,
                o = n & 268435455;
            if (o !== 0) {
                var s = o & ~i;
                s === 0 ? (a &= o, a !== 0 && (r = Nt(a))) : r = Nt(s)
            } else o = n & ~i, o === 0 ? a !== 0 && (r = Nt(a)) : r = Nt(o);
            if (r === 0) return 0;
            if (t !== 0 && t !== r && (t & i) === 0 && (i = r & -r, a = t & -t, i >= a || i === 16 && a & 4194240)) return t;
            if (r & 4 && (r |= n & 16), t = e.entangledLanes, t !== 0)
                for (e = e.entanglements, t &= r; 0 < t;) n = 31 - Dt(t), i = 1 << n, r |= e[n], t &= ~i;
            return r
        }

        function Ft(e, t) {
            switch (e) {
                case 1:
                case 2:
                case 4:
                    return t + 250;
                case 8:
                case 16:
                case 32:
                case 64:
                case 128:
                case 256:
                case 512:
                case 1024:
                case 2048:
                case 4096:
                case 8192:
                case 16384:
                case 32768:
                case 65536:
                case 131072:
                case 262144:
                case 524288:
                case 1048576:
                case 2097152:
                    return t + 5e3;
                case 4194304:
                case 8388608:
                case 16777216:
                case 33554432:
                case 67108864:
                    return -1;
                case 134217728:
                case 268435456:
                case 536870912:
                case 1073741824:
                    return -1;
                default:
                    return -1
            }
        }

        function It(e, t) {
            for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes; 0 < a;) {
                var o = 31 - Dt(a),
                    s = 1 << o,
                    c = i[o];
                c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = Ft(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s
            }
        }

        function Lt(e) {
            return e = e.pendingLanes & -1073741825, e === 0 ? e & 1073741824 ? 1073741824 : 0 : e
        }

        function Rt() {
            var e = jt;
            return jt <<= 1, !(jt & 4194240) && (jt = 64), e
        }

        function zt(e) {
            for (var t = [], n = 0; 31 > n; n++) t.push(e);
            return t
        }

        function Bt(e, t, n) {
            e.pendingLanes |= t, t !== 536870912 && (e.suspendedLanes = 0, e.pingedLanes = 0), e = e.eventTimes, t = 31 - Dt(t), e[t] = n
        }

        function Vt(e, t) {
            var n = e.pendingLanes & ~t;
            e.pendingLanes = t, e.suspendedLanes = 0, e.pingedLanes = 0, e.expiredLanes &= t, e.mutableReadLanes &= t, e.entangledLanes &= t, t = e.entanglements;
            var r = e.eventTimes;
            for (e = e.expirationTimes; 0 < n;) {
                var i = 31 - Dt(n),
                    a = 1 << i;
                t[i] = 0, r[i] = -1, e[i] = -1, n &= ~a
            }
        }

        function Ht(e, t) {
            var n = e.entangledLanes |= t;
            for (e = e.entanglements; n;) {
                var r = 31 - Dt(n),
                    i = 1 << r;
                i & t | e[r] & t && (e[r] |= t), n &= ~i
            }
        }
        var z = 0;

        function Ut(e) {
            return e &= -e, 1 < e ? 4 < e ? e & 268435455 ? 16 : 536870912 : 4 : 1
        }
        var Wt, Gt, Kt, qt, Jt, Yt = !1,
            Xt = [],
            Zt = null,
            Qt = null,
            $t = null,
            en = new Map,
            tn = new Map,
            nn = [],
            rn = `mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit`.split(` `);

        function an(e, t) {
            switch (e) {
                case `focusin`:
                case `focusout`:
                    Zt = null;
                    break;
                case `dragenter`:
                case `dragleave`:
                    Qt = null;
                    break;
                case `mouseover`:
                case `mouseout`:
                    $t = null;
                    break;
                case `pointerover`:
                case `pointerout`:
                    en.delete(t.pointerId);
                    break;
                case `gotpointercapture`:
                case `lostpointercapture`:
                    tn.delete(t.pointerId)
            }
        }

        function on(e, t, n, r, i, a) {
            return e === null || e.nativeEvent !== a ? (e = {
                blockedOn: t,
                domEventName: n,
                eventSystemFlags: r,
                nativeEvent: a,
                targetContainers: [i]
            }, t !== null && (t = Hi(t), t !== null && Gt(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e)
        }

        function sn(e, t, n, r, i) {
            switch (t) {
                case `focusin`:
                    return Zt = on(Zt, e, t, n, r, i), !0;
                case `dragenter`:
                    return Qt = on(Qt, e, t, n, r, i), !0;
                case `mouseover`:
                    return $t = on($t, e, t, n, r, i), !0;
                case `pointerover`:
                    var a = i.pointerId;
                    return en.set(a, on(en.get(a) || null, e, t, n, r, i)), !0;
                case `gotpointercapture`:
                    return a = i.pointerId, tn.set(a, on(tn.get(a) || null, e, t, n, r, i)), !0
            }
            return !1
        }

        function cn(e) {
            var t = Vi(e.target);
            if (t !== null) {
                var n = st(t);
                if (n !== null) {
                    if (t = n.tag, t === 13) {
                        if (t = ct(n), t !== null) {
                            e.blockedOn = t, Jt(e.priority, function() {
                                Kt(n)
                            });
                            return
                        }
                    } else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
                        e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
                        return
                    }
                }
            }
            e.blockedOn = null
        }

        function ln(e) {
            if (e.blockedOn !== null) return !1;
            for (var t = e.targetContainers; 0 < t.length;) {
                var n = bn(e.domEventName, e.eventSystemFlags, t[0], e.nativeEvent);
                if (n === null) {
                    n = e.nativeEvent;
                    var r = new n.constructor(n.type, n);
                    ze = r, n.target.dispatchEvent(r), ze = null
                } else return t = Hi(n), t !== null && Gt(t), e.blockedOn = n, !1;
                t.shift()
            }
            return !0
        }

        function un(e, t, n) {
            ln(e) && n.delete(t)
        }

        function dn() {
            Yt = !1, Zt !== null && ln(Zt) && (Zt = null), Qt !== null && ln(Qt) && (Qt = null), $t !== null && ln($t) && ($t = null), en.forEach(un), tn.forEach(un)
        }

        function fn(e, t) {
            e.blockedOn === t && (e.blockedOn = null, Yt || (Yt = !0, n.unstable_scheduleCallback(n.unstable_NormalPriority, dn)))
        }

        function pn(e) {
            function t(t) {
                return fn(t, e)
            }
            if (0 < Xt.length) {
                fn(Xt[0], e);
                for (var n = 1; n < Xt.length; n++) {
                    var r = Xt[n];
                    r.blockedOn === e && (r.blockedOn = null)
                }
            }
            for (Zt !== null && fn(Zt, e), Qt !== null && fn(Qt, e), $t !== null && fn($t, e), en.forEach(t), tn.forEach(t), n = 0; n < nn.length; n++) r = nn[n], r.blockedOn === e && (r.blockedOn = null);
            for (; 0 < nn.length && (n = nn[0], n.blockedOn === null);) cn(n), n.blockedOn === null && nn.shift()
        }
        var mn = S.ReactCurrentBatchConfig,
            hn = !0;

        function gn(e, t, n, r) {
            var i = z,
                a = mn.transition;
            mn.transition = null;
            try {
                z = 1, vn(e, t, n, r)
            } finally {
                z = i, mn.transition = a
            }
        }

        function _n(e, t, n, r) {
            var i = z,
                a = mn.transition;
            mn.transition = null;
            try {
                z = 4, vn(e, t, n, r)
            } finally {
                z = i, mn.transition = a
            }
        }

        function vn(e, t, n, r) {
            if (hn) {
                var i = bn(e, t, n, r);
                if (i === null) pi(e, t, r, yn, n), an(e, r);
                else if (sn(i, e, t, n, r)) r.stopPropagation();
                else if (an(e, r), t & 4 && -1 < rn.indexOf(e)) {
                    for (; i !== null;) {
                        var a = Hi(i);
                        if (a !== null && Wt(a), a = bn(e, t, n, r), a === null && pi(e, t, r, yn, n), a === i) break;
                        i = a
                    }
                    i !== null && r.stopPropagation()
                } else pi(e, t, r, null, n)
            }
        }
        var yn = null;

        function bn(e, t, n, r) {
            if (yn = null, e = Be(r), e = Vi(e), e !== null)
                if (t = st(e), t === null) e = null;
                else if (n = t.tag, n === 13) {
                if (e = ct(t), e !== null) return e;
                e = null
            } else if (n === 3) {
                if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
                e = null
            } else t !== e && (e = null);
            return yn = e, null
        }

        function xn(e) {
            switch (e) {
                case `cancel`:
                case `click`:
                case `close`:
                case `contextmenu`:
                case `copy`:
                case `cut`:
                case `auxclick`:
                case `dblclick`:
                case `dragend`:
                case `dragstart`:
                case `drop`:
                case `focusin`:
                case `focusout`:
                case `input`:
                case `invalid`:
                case `keydown`:
                case `keypress`:
                case `keyup`:
                case `mousedown`:
                case `mouseup`:
                case `paste`:
                case `pause`:
                case `play`:
                case `pointercancel`:
                case `pointerdown`:
                case `pointerup`:
                case `ratechange`:
                case `reset`:
                case `resize`:
                case `seeked`:
                case `submit`:
                case `touchcancel`:
                case `touchend`:
                case `touchstart`:
                case `volumechange`:
                case `change`:
                case `selectionchange`:
                case `textInput`:
                case `compositionstart`:
                case `compositionend`:
                case `compositionupdate`:
                case `beforeblur`:
                case `afterblur`:
                case `beforeinput`:
                case `blur`:
                case `fullscreenchange`:
                case `focus`:
                case `hashchange`:
                case `popstate`:
                case `select`:
                case `selectstart`:
                    return 1;
                case `drag`:
                case `dragenter`:
                case `dragexit`:
                case `dragleave`:
                case `dragover`:
                case `mousemove`:
                case `mouseout`:
                case `mouseover`:
                case `pointermove`:
                case `pointerout`:
                case `pointerover`:
                case `scroll`:
                case `toggle`:
                case `touchmove`:
                case `wheel`:
                case `mouseenter`:
                case `mouseleave`:
                case `pointerenter`:
                case `pointerleave`:
                    return 4;
                case `message`:
                    switch (vt()) {
                        case yt:
                            return 1;
                        case bt:
                            return 4;
                        case xt:
                        case St:
                            return 16;
                        case Ct:
                            return 536870912;
                        default:
                            return 16
                    }
                default:
                    return 16
            }
        }
        var Sn = null,
            Cn = null,
            wn = null;

        function Tn() {
            if (wn) return wn;
            var e, t = Cn,
                n = t.length,
                r, i = `value` in Sn ? Sn.value : Sn.textContent,
                a = i.length;
            for (e = 0; e < n && t[e] === i[e]; e++);
            var o = n - e;
            for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
            return wn = i.slice(e, 1 < r ? 1 - r : void 0)
        }

        function En(e) {
            var t = e.keyCode;
            return `charCode` in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0
        }

        function Dn() {
            return !0
        }

        function On() {
            return !1
        }

        function kn(e) {
            function t(t, n, r, i, a) {
                for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
                return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? Dn : On, this.isPropagationStopped = On, this
            }
            return P(t.prototype, {
                preventDefault: function() {
                    this.defaultPrevented = !0;
                    var e = this.nativeEvent;
                    e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != `unknown` && (e.returnValue = !1), this.isDefaultPrevented = Dn)
                },
                stopPropagation: function() {
                    var e = this.nativeEvent;
                    e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != `unknown` && (e.cancelBubble = !0), this.isPropagationStopped = Dn)
                },
                persist: function() {},
                isPersistent: Dn
            }), t
        }
        var An = {
                eventPhase: 0,
                bubbles: 0,
                cancelable: 0,
                timeStamp: function(e) {
                    return e.timeStamp || Date.now()
                },
                defaultPrevented: 0,
                isTrusted: 0
            },
            jn = kn(An),
            Mn = P({}, An, {
                view: 0,
                detail: 0
            }),
            Nn = kn(Mn),
            Pn, Fn, In, Ln = P({}, Mn, {
                screenX: 0,
                screenY: 0,
                clientX: 0,
                clientY: 0,
                pageX: 0,
                pageY: 0,
                ctrlKey: 0,
                shiftKey: 0,
                altKey: 0,
                metaKey: 0,
                getModifierState: Jn,
                button: 0,
                buttons: 0,
                relatedTarget: function(e) {
                    return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget
                },
                movementX: function(e) {
                    return `movementX` in e ? e.movementX : (e !== In && (In && e.type === `mousemove` ? (Pn = e.screenX - In.screenX, Fn = e.screenY - In.screenY) : Fn = Pn = 0, In = e), Pn)
                },
                movementY: function(e) {
                    return `movementY` in e ? e.movementY : Fn
                }
            }),
            Rn = kn(Ln),
            zn = kn(P({}, Ln, {
                dataTransfer: 0
            })),
            Bn = kn(P({}, Mn, {
                relatedTarget: 0
            })),
            Vn = kn(P({}, An, {
                animationName: 0,
                elapsedTime: 0,
                pseudoElement: 0
            })),
            Hn = kn(P({}, An, {
                clipboardData: function(e) {
                    return `clipboardData` in e ? e.clipboardData : window.clipboardData
                }
            })),
            Un = kn(P({}, An, {
                data: 0
            })),
            Wn = {
                Esc: `Escape`,
                Spacebar: ` `,
                Left: `ArrowLeft`,
                Up: `ArrowUp`,
                Right: `ArrowRight`,
                Down: `ArrowDown`,
                Del: `Delete`,
                Win: `OS`,
                Menu: `ContextMenu`,
                Apps: `ContextMenu`,
                Scroll: `ScrollLock`,
                MozPrintableKey: `Unidentified`
            },
            Gn = {
                8: `Backspace`,
                9: `Tab`,
                12: `Clear`,
                13: `Enter`,
                16: `Shift`,
                17: `Control`,
                18: `Alt`,
                19: `Pause`,
                20: `CapsLock`,
                27: `Escape`,
                32: ` `,
                33: `PageUp`,
                34: `PageDown`,
                35: `End`,
                36: `Home`,
                37: `ArrowLeft`,
                38: `ArrowUp`,
                39: `ArrowRight`,
                40: `ArrowDown`,
                45: `Insert`,
                46: `Delete`,
                112: `F1`,
                113: `F2`,
                114: `F3`,
                115: `F4`,
                116: `F5`,
                117: `F6`,
                118: `F7`,
                119: `F8`,
                120: `F9`,
                121: `F10`,
                122: `F11`,
                123: `F12`,
                144: `NumLock`,
                145: `ScrollLock`,
                224: `Meta`
            },
            Kn = {
                Alt: `altKey`,
                Control: `ctrlKey`,
                Meta: `metaKey`,
                Shift: `shiftKey`
            };

        function qn(e) {
            var t = this.nativeEvent;
            return t.getModifierState ? t.getModifierState(e) : (e = Kn[e]) ? !!t[e] : !1
        }

        function Jn() {
            return qn
        }
        var Yn = kn(P({}, Mn, {
                key: function(e) {
                    if (e.key) {
                        var t = Wn[e.key] || e.key;
                        if (t !== `Unidentified`) return t
                    }
                    return e.type === `keypress` ? (e = En(e), e === 13 ? `Enter` : String.fromCharCode(e)) : e.type === `keydown` || e.type === `keyup` ? Gn[e.keyCode] || `Unidentified` : ``
                },
                code: 0,
                location: 0,
                ctrlKey: 0,
                shiftKey: 0,
                altKey: 0,
                metaKey: 0,
                repeat: 0,
                locale: 0,
                getModifierState: Jn,
                charCode: function(e) {
                    return e.type === `keypress` ? En(e) : 0
                },
                keyCode: function(e) {
                    return e.type === `keydown` || e.type === `keyup` ? e.keyCode : 0
                },
                which: function(e) {
                    return e.type === `keypress` ? En(e) : e.type === `keydown` || e.type === `keyup` ? e.keyCode : 0
                }
            })),
            Xn = kn(P({}, Ln, {
                pointerId: 0,
                width: 0,
                height: 0,
                pressure: 0,
                tangentialPressure: 0,
                tiltX: 0,
                tiltY: 0,
                twist: 0,
                pointerType: 0,
                isPrimary: 0
            })),
            Zn = kn(P({}, Mn, {
                touches: 0,
                targetTouches: 0,
                changedTouches: 0,
                altKey: 0,
                metaKey: 0,
                ctrlKey: 0,
                shiftKey: 0,
                getModifierState: Jn
            })),
            Qn = kn(P({}, An, {
                propertyName: 0,
                elapsedTime: 0,
                pseudoElement: 0
            })),
            $n = kn(P({}, Ln, {
                deltaX: function(e) {
                    return `deltaX` in e ? e.deltaX : `wheelDeltaX` in e ? -e.wheelDeltaX : 0
                },
                deltaY: function(e) {
                    return `deltaY` in e ? e.deltaY : `wheelDeltaY` in e ? -e.wheelDeltaY : `wheelDelta` in e ? -e.wheelDelta : 0
                },
                deltaZ: 0,
                deltaMode: 0
            })),
            er = [9, 13, 27, 32],
            tr = c && `CompositionEvent` in window,
            nr = null;
        c && `documentMode` in document && (nr = document.documentMode);
        var rr = c && `TextEvent` in window && !nr,
            ir = c && (!tr || nr && 8 < nr && 11 >= nr),
            ar = ` `,
            or = !1;

        function sr(e, t) {
            switch (e) {
                case `keyup`:
                    return er.indexOf(t.keyCode) !== -1;
                case `keydown`:
                    return t.keyCode !== 229;
                case `keypress`:
                case `mousedown`:
                case `focusout`:
                    return !0;
                default:
                    return !1
            }
        }

        function cr(e) {
            return e = e.detail, typeof e == `object` && `data` in e ? e.data : null
        }
        var lr = !1;

        function ur(e, t) {
            switch (e) {
                case `compositionend`:
                    return cr(t);
                case `keypress`:
                    return t.which === 32 ? (or = !0, ar) : null;
                case `textInput`:
                    return e = t.data, e === ar && or ? null : e;
                default:
                    return null
            }
        }

        function dr(e, t) {
            if (lr) return e === `compositionend` || !tr && sr(e, t) ? (e = Tn(), wn = Cn = Sn = null, lr = !1, e) : null;
            switch (e) {
                case `paste`:
                    return null;
                case `keypress`:
                    if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
                        if (t.char && 1 < t.char.length) return t.char;
                        if (t.which) return String.fromCharCode(t.which)
                    }
                    return null;
                case `compositionend`:
                    return ir && t.locale !== `ko` ? null : t.data;
                default:
                    return null
            }
        }
        var fr = {
            color: !0,
            date: !0,
            datetime: !0,
            "datetime-local": !0,
            email: !0,
            month: !0,
            number: !0,
            password: !0,
            range: !0,
            search: !0,
            tel: !0,
            text: !0,
            time: !0,
            url: !0,
            week: !0
        };

        function pr(e) {
            var t = e && e.nodeName && e.nodeName.toLowerCase();
            return t === `input` ? !!fr[e.type] : t === `textarea`
        }

        function mr(e, t, n, r) {
            Ge(r), t = hi(t, `onChange`), 0 < t.length && (n = new jn(`onChange`, `change`, null, n, r), e.push({
                event: n,
                listeners: t
            }))
        }
        var hr = null,
            gr = null;

        function _r(e) {
            ci(e, 0)
        }

        function vr(e) {
            if (pe(Ui(e))) return e
        }

        function yr(e, t) {
            if (e === `change`) return t
        }
        var br = !1;
        if (c) {
            var xr;
            if (c) {
                var Sr = `oninput` in document;
                if (!Sr) {
                    var Cr = document.createElement(`div`);
                    Cr.setAttribute(`oninput`, `return;`), Sr = typeof Cr.oninput == `function`
                }
                xr = Sr
            } else xr = !1;
            br = xr && (!document.documentMode || 9 < document.documentMode)
        }

        function wr() {
            hr && (hr.detachEvent(`onpropertychange`, Tr), gr = hr = null)
        }

        function Tr(e) {
            if (e.propertyName === `value` && vr(gr)) {
                var t = [];
                mr(t, gr, e, Be(e)), Ye(_r, t)
            }
        }

        function Er(e, t, n) {
            e === `focusin` ? (wr(), hr = t, gr = n, hr.attachEvent(`onpropertychange`, Tr)) : e === `focusout` && wr()
        }

        function Dr(e) {
            if (e === `selectionchange` || e === `keyup` || e === `keydown`) return vr(gr)
        }

        function Or(e, t) {
            if (e === `click`) return vr(t)
        }

        function kr(e, t) {
            if (e === `input` || e === `change`) return vr(t)
        }

        function Ar(e, t) {
            return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t
        }
        var jr = typeof Object.is == `function` ? Object.is : Ar;

        function Mr(e, t) {
            if (jr(e, t)) return !0;
            if (typeof e != `object` || !e || typeof t != `object` || !t) return !1;
            var n = Object.keys(e),
                r = Object.keys(t);
            if (n.length !== r.length) return !1;
            for (r = 0; r < n.length; r++) {
                var i = n[r];
                if (!l.call(t, i) || !jr(e[i], t[i])) return !1
            }
            return !0
        }

        function Nr(e) {
            for (; e && e.firstChild;) e = e.firstChild;
            return e
        }

        function Pr(e, t) {
            var n = Nr(e);
            e = 0;
            for (var r; n;) {
                if (n.nodeType === 3) {
                    if (r = e + n.textContent.length, e <= t && r >= t) return {
                        node: n,
                        offset: t - e
                    };
                    e = r
                }
                a: {
                    for (; n;) {
                        if (n.nextSibling) {
                            n = n.nextSibling;
                            break a
                        }
                        n = n.parentNode
                    }
                    n = void 0
                }
                n = Nr(n)
            }
        }

        function Fr(e, t) {
            return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Fr(e, t.parentNode) : `contains` in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1
        }

        function Ir() {
            for (var e = window, t = me(); t instanceof e.HTMLIFrameElement;) {
                try {
                    var n = typeof t.contentWindow.location.href == `string`
                } catch {
                    n = !1
                }
                if (n) e = t.contentWindow;
                else break;
                t = me(e.document)
            }
            return t
        }

        function Lr(e) {
            var t = e && e.nodeName && e.nodeName.toLowerCase();
            return t && (t === `input` && (e.type === `text` || e.type === `search` || e.type === `tel` || e.type === `url` || e.type === `password`) || t === `textarea` || e.contentEditable === `true`)
        }

        function Rr(e) {
            var t = Ir(),
                n = e.focusedElem,
                r = e.selectionRange;
            if (t !== n && n && n.ownerDocument && Fr(n.ownerDocument.documentElement, n)) {
                if (r !== null && Lr(n)) {
                    if (t = r.start, e = r.end, e === void 0 && (e = t), `selectionStart` in n) n.selectionStart = t, n.selectionEnd = Math.min(e, n.value.length);
                    else if (e = (t = n.ownerDocument || document) && t.defaultView || window, e.getSelection) {
                        e = e.getSelection();
                        var i = n.textContent.length,
                            a = Math.min(r.start, i);
                        r = r.end === void 0 ? a : Math.min(r.end, i), !e.extend && a > r && (i = r, r = a, a = i), i = Pr(n, a);
                        var o = Pr(n, r);
                        i && o && (e.rangeCount !== 1 || e.anchorNode !== i.node || e.anchorOffset !== i.offset || e.focusNode !== o.node || e.focusOffset !== o.offset) && (t = t.createRange(), t.setStart(i.node, i.offset), e.removeAllRanges(), a > r ? (e.addRange(t), e.extend(o.node, o.offset)) : (t.setEnd(o.node, o.offset), e.addRange(t)))
                    }
                }
                for (t = [], e = n; e = e.parentNode;) e.nodeType === 1 && t.push({
                    element: e,
                    left: e.scrollLeft,
                    top: e.scrollTop
                });
                for (typeof n.focus == `function` && n.focus(), n = 0; n < t.length; n++) e = t[n], e.element.scrollLeft = e.left, e.element.scrollTop = e.top
            }
        }
        var zr = c && `documentMode` in document && 11 >= document.documentMode,
            Br = null,
            Vr = null,
            Hr = null,
            Ur = !1;

        function Wr(e, t, n) {
            var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
            Ur || Br == null || Br !== me(r) || (r = Br, `selectionStart` in r && Lr(r) ? r = {
                start: r.selectionStart,
                end: r.selectionEnd
            } : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
                anchorNode: r.anchorNode,
                anchorOffset: r.anchorOffset,
                focusNode: r.focusNode,
                focusOffset: r.focusOffset
            }), Hr && Mr(Hr, r) || (Hr = r, r = hi(Vr, `onSelect`), 0 < r.length && (t = new jn(`onSelect`, `select`, null, t, n), e.push({
                event: t,
                listeners: r
            }), t.target = Br)))
        }

        function Gr(e, t) {
            var n = {};
            return n[e.toLowerCase()] = t.toLowerCase(), n[`Webkit` + e] = `webkit` + t, n[`Moz` + e] = `moz` + t, n
        }
        var Kr = {
                animationend: Gr(`Animation`, `AnimationEnd`),
                animationiteration: Gr(`Animation`, `AnimationIteration`),
                animationstart: Gr(`Animation`, `AnimationStart`),
                transitionend: Gr(`Transition`, `TransitionEnd`)
            },
            qr = {},
            Jr = {};
        c && (Jr = document.createElement(`div`).style, `AnimationEvent` in window || (delete Kr.animationend.animation, delete Kr.animationiteration.animation, delete Kr.animationstart.animation), `TransitionEvent` in window || delete Kr.transitionend.transition);

        function Yr(e) {
            if (qr[e]) return qr[e];
            if (!Kr[e]) return e;
            var t = Kr[e],
                n;
            for (n in t)
                if (t.hasOwnProperty(n) && n in Jr) return qr[e] = t[n];
            return e
        }
        var Xr = Yr(`animationend`),
            Zr = Yr(`animationiteration`),
            Qr = Yr(`animationstart`),
            $r = Yr(`transitionend`),
            ei = new Map,
            ti = `abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel`.split(` `);

        function ni(e, t) {
            ei.set(e, t), o(t, [e])
        }
        for (var ri = 0; ri < ti.length; ri++) {
            var ii = ti[ri];
            ni(ii.toLowerCase(), `on` + (ii[0].toUpperCase() + ii.slice(1)))
        }
        ni(Xr, `onAnimationEnd`), ni(Zr, `onAnimationIteration`), ni(Qr, `onAnimationStart`), ni(`dblclick`, `onDoubleClick`), ni(`focusin`, `onFocus`), ni(`focusout`, `onBlur`), ni($r, `onTransitionEnd`), s(`onMouseEnter`, [`mouseout`, `mouseover`]), s(`onMouseLeave`, [`mouseout`, `mouseover`]), s(`onPointerEnter`, [`pointerout`, `pointerover`]), s(`onPointerLeave`, [`pointerout`, `pointerover`]), o(`onChange`, `change click focusin focusout input keydown keyup selectionchange`.split(` `)), o(`onSelect`, `focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange`.split(` `)), o(`onBeforeInput`, [`compositionend`, `keypress`, `textInput`, `paste`]), o(`onCompositionEnd`, `compositionend focusout keydown keypress keyup mousedown`.split(` `)), o(`onCompositionStart`, `compositionstart focusout keydown keypress keyup mousedown`.split(` `)), o(`onCompositionUpdate`, `compositionupdate focusout keydown keypress keyup mousedown`.split(` `));
        var ai = `abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting`.split(` `),
            oi = new Set(`cancel close invalid load scroll toggle`.split(` `).concat(ai));

        function si(e, t, n) {
            var r = e.type || `unknown-event`;
            e.currentTarget = n, ot(r, t, void 0, e), e.currentTarget = null
        }

        function ci(e, t) {
            t = (t & 4) != 0;
            for (var n = 0; n < e.length; n++) {
                var r = e[n],
                    i = r.event;
                r = r.listeners;
                a: {
                    var a = void 0;
                    if (t)
                        for (var o = r.length - 1; 0 <= o; o--) {
                            var s = r[o],
                                c = s.instance,
                                l = s.currentTarget;
                            if (s = s.listener, c !== a && i.isPropagationStopped()) break a;
                            si(i, s, l), a = c
                        } else
                            for (o = 0; o < r.length; o++) {
                                if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break a;
                                si(i, s, l), a = c
                            }
                }
            }
            if (nt) throw e = rt, nt = !1, rt = null, e
        }

        function B(e, t) {
            var n = t[Ri];
            n === void 0 && (n = t[Ri] = new Set);
            var r = e + `__bubble`;
            n.has(r) || (fi(t, e, 2, !1), n.add(r))
        }

        function li(e, t, n) {
            var r = 0;
            t && (r |= 4), fi(n, e, r, t)
        }
        var ui = `_reactListening` + Math.random().toString(36).slice(2);

        function di(e) {
            if (!e[ui]) {
                e[ui] = !0, i.forEach(function(t) {
                    t !== `selectionchange` && (oi.has(t) || li(t, !1, e), li(t, !0, e))
                });
                var t = e.nodeType === 9 ? e : e.ownerDocument;
                t === null || t[ui] || (t[ui] = !0, li(`selectionchange`, !1, t))
            }
        }

        function fi(e, t, n, r) {
            switch (xn(t)) {
                case 1:
                    var i = gn;
                    break;
                case 4:
                    i = _n;
                    break;
                default:
                    i = vn
            }
            n = i.bind(null, t, n, e), i = void 0, !Ze || t !== `touchstart` && t !== `touchmove` && t !== `wheel` || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
                capture: !0,
                passive: i
            }) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, {
                passive: i
            })
        }

        function pi(e, t, n, r, i) {
            var a = r;
            if (!(t & 1) && !(t & 2) && r !== null) a: for (;;) {
                if (r === null) return;
                var o = r.tag;
                if (o === 3 || o === 4) {
                    var s = r.stateNode.containerInfo;
                    if (s === i || s.nodeType === 8 && s.parentNode === i) break;
                    if (o === 4)
                        for (o = r.return; o !== null;) {
                            var c = o.tag;
                            if ((c === 3 || c === 4) && (c = o.stateNode.containerInfo, c === i || c.nodeType === 8 && c.parentNode === i)) return;
                            o = o.return
                        }
                    for (; s !== null;) {
                        if (o = Vi(s), o === null) return;
                        if (c = o.tag, c === 5 || c === 6) {
                            r = a = o;
                            continue a
                        }
                        s = s.parentNode
                    }
                }
                r = r.return
            }
            Ye(function() {
                var r = a,
                    i = Be(n),
                    o = [];
                a: {
                    var s = ei.get(e);
                    if (s !== void 0) {
                        var c = jn,
                            l = e;
                        switch (e) {
                            case `keypress`:
                                if (En(n) === 0) break a;
                            case `keydown`:
                            case `keyup`:
                                c = Yn;
                                break;
                            case `focusin`:
                                l = `focus`, c = Bn;
                                break;
                            case `focusout`:
                                l = `blur`, c = Bn;
                                break;
                            case `beforeblur`:
                            case `afterblur`:
                                c = Bn;
                                break;
                            case `click`:
                                if (n.button === 2) break a;
                            case `auxclick`:
                            case `dblclick`:
                            case `mousedown`:
                            case `mousemove`:
                            case `mouseup`:
                            case `mouseout`:
                            case `mouseover`:
                            case `contextmenu`:
                                c = Rn;
                                break;
                            case `drag`:
                            case `dragend`:
                            case `dragenter`:
                            case `dragexit`:
                            case `dragleave`:
                            case `dragover`:
                            case `dragstart`:
                            case `drop`:
                                c = zn;
                                break;
                            case `touchcancel`:
                            case `touchend`:
                            case `touchmove`:
                            case `touchstart`:
                                c = Zn;
                                break;
                            case Xr:
                            case Zr:
                            case Qr:
                                c = Vn;
                                break;
                            case $r:
                                c = Qn;
                                break;
                            case `scroll`:
                                c = Nn;
                                break;
                            case `wheel`:
                                c = $n;
                                break;
                            case `copy`:
                            case `cut`:
                            case `paste`:
                                c = Hn;
                                break;
                            case `gotpointercapture`:
                            case `lostpointercapture`:
                            case `pointercancel`:
                            case `pointerdown`:
                            case `pointermove`:
                            case `pointerout`:
                            case `pointerover`:
                            case `pointerup`:
                                c = Xn
                        }
                        var u = (t & 4) != 0,
                            d = !u && e === `scroll`,
                            f = u ? s === null ? null : s + `Capture` : s;
                        u = [];
                        for (var p = r, m; p !== null;) {
                            m = p;
                            var h = m.stateNode;
                            if (m.tag === 5 && h !== null && (m = h, f !== null && (h = Xe(p, f), h != null && u.push(mi(p, h, m)))), d) break;
                            p = p.return
                        }
                        0 < u.length && (s = new c(s, l, null, n, i), o.push({
                            event: s,
                            listeners: u
                        }))
                    }
                }
                if (!(t & 7)) {
                    a: {
                        if (s = e === `mouseover` || e === `pointerover`, c = e === `mouseout` || e === `pointerout`, s && n !== ze && (l = n.relatedTarget || n.fromElement) && (Vi(l) || l[Li])) break a;
                        if ((c || s) && (s = i.window === i ? i : (s = i.ownerDocument) ? s.defaultView || s.parentWindow : window, c ? (l = n.relatedTarget || n.toElement, c = r, l = l ? Vi(l) : null, l !== null && (d = st(l), l !== d || l.tag !== 5 && l.tag !== 6) && (l = null)) : (c = null, l = r), c !== l)) {
                            if (u = Rn, h = `onMouseLeave`, f = `onMouseEnter`, p = `mouse`, (e === `pointerout` || e === `pointerover`) && (u = Xn, h = `onPointerLeave`, f = `onPointerEnter`, p = `pointer`), d = c == null ? s : Ui(c), m = l == null ? s : Ui(l), s = new u(h, p + `leave`, c, n, i), s.target = d, s.relatedTarget = m, h = null, Vi(i) === r && (u = new u(f, p + `enter`, l, n, i), u.target = m, u.relatedTarget = d, h = u), d = h, c && l) b: {
                                for (u = c, f = l, p = 0, m = u; m; m = gi(m)) p++;
                                for (m = 0, h = f; h; h = gi(h)) m++;
                                for (; 0 < p - m;) u = gi(u),
                                p--;
                                for (; 0 < m - p;) f = gi(f),
                                m--;
                                for (; p--;) {
                                    if (u === f || f !== null && u === f.alternate) break b;
                                    u = gi(u), f = gi(f)
                                }
                                u = null
                            }
                            else u = null;
                            c !== null && _i(o, s, c, u, !1), l !== null && d !== null && _i(o, d, l, u, !0)
                        }
                    }
                    a: {
                        if (s = r ? Ui(r) : window, c = s.nodeName && s.nodeName.toLowerCase(), c === `select` || c === `input` && s.type === `file`) var g = yr;
                        else if (pr(s))
                            if (br) g = kr;
                            else {
                                g = Dr;
                                var _ = Er
                            }
                        else(c = s.nodeName) && c.toLowerCase() === `input` && (s.type === `checkbox` || s.type === `radio`) && (g = Or);
                        if (g && = g(e, r)) {
                            mr(o, g, n, i);
                            break a
                        }
                        _ && _(e, s, r),
                        e === `focusout` && (_ = s._wrapperState) && _.controlled && s.type === `number` && be(s, `number`, s.value)
                    }
                    switch (_ = r ? Ui(r) : window, e) {
                        case `focusin`:
                            (pr(_) || _.contentEditable === `true`) && (Br = _, Vr = r, Hr = null);
                            break;
                        case `focusout`:
                            Hr = Vr = Br = null;
                            break;
                        case `mousedown`:
                            Ur = !0;
                            break;
                        case `contextmenu`:
                        case `mouseup`:
                        case `dragend`:
                            Ur = !1, Wr(o, n, i);
                            break;
                        case `selectionchange`:
                            if (zr) break;
                        case `keydown`:
                        case `keyup`:
                            Wr(o, n, i)
                    }
                    var v;
                    if (tr) b: {
                        switch (e) {
                            case `compositionstart`:
                                var y = `onCompositionStart`;
                                break b;
                            case `compositionend`:
                                y = `onCompositionEnd`;
                                break b;
                            case `compositionupdate`:
                                y = `onCompositionUpdate`;
                                break b
                        }
                        y = void 0
                    }
                    else lr ? sr(e, n) && (y = `onCompositionEnd`) : e === `keydown` && n.keyCode === 229 && (y = `onCompositionStart`);y && (ir && n.locale !== `ko` && (lr || y !== `onCompositionStart` ? y === `onCompositionEnd` && lr && (v = Tn()) : (Sn = i, Cn = `value` in Sn ? Sn.value : Sn.textContent, lr = !0)), _ = hi(r, y), 0 < _.length && (y = new Un(y, e, null, n, i), o.push({
                        event: y,
                        listeners: _
                    }), v ? y.data = v : (v = cr(n), v !== null && (y.data = v)))),
                    (v = rr ? ur(e, n) : dr(e, n)) && (r = hi(r, `onBeforeInput`), 0 < r.length && (i = new Un(`onBeforeInput`, `beforeinput`, null, n, i), o.push({
                        event: i,
                        listeners: r
                    }), i.data = v))
                }
                ci(o, t)
            })
        }

        function mi(e, t, n) {
            return {
                instance: e,
                listener: t,
                currentTarget: n
            }
        }

        function hi(e, t) {
            for (var n = t + `Capture`, r = []; e !== null;) {
                var i = e,
                    a = i.stateNode;
                i.tag === 5 && a !== null && (i = a, a = Xe(e, n), a != null && r.unshift(mi(e, a, i)), a = Xe(e, t), a != null && r.push(mi(e, a, i))), e = e.return
            }
            return r
        }

        function gi(e) {
            if (e === null) return null;
            do e = e.return; while (e && e.tag !== 5);
            return e || null
        }

        function _i(e, t, n, r, i) {
            for (var a = t._reactName, o = []; n !== null && n !== r;) {
                var s = n,
                    c = s.alternate,
                    l = s.stateNode;
                if (c !== null && c === r) break;
                s.tag === 5 && l !== null && (s = l, i ? (c = Xe(n, a), c != null && o.unshift(mi(n, c, s))) : i || (c = Xe(n, a), c != null && o.push(mi(n, c, s)))), n = n.return
            }
            o.length !== 0 && e.push({
                event: t,
                listeners: o
            })
        }
        var vi = /\r\n?/g,
            yi = /\u0000|\uFFFD/g;

        function bi(e) {
            return (typeof e == `string` ? e : `` + e).replace(vi, `
`).replace(yi, ``)
        }

        function xi(e, t, n) {
            if (t = bi(t), bi(e) !== t && n) throw Error(r(425))
        }

        function Si() {}
        var Ci = null,
            wi = null;

        function Ti(e, t) {
            return e === `textarea` || e === `noscript` || typeof t.children == `string` || typeof t.children == `number` || typeof t.dangerouslySetInnerHTML == `object` && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null
        }
        var Ei = typeof setTimeout == `function` ? setTimeout : void 0,
            Di = typeof clearTimeout == `function` ? clearTimeout : void 0,
            Oi = typeof Promise == `function` ? Promise : void 0,
            ki = typeof queueMicrotask == `function` ? queueMicrotask : Oi === void 0 ? Ei : function(e) {
                return Oi.resolve(null).then(e).catch(Ai)
            };

        function Ai(e) {
            setTimeout(function() {
                throw e
            })
        }

        function ji(e, t) {
            var n = t,
                r = 0;
            do {
                var i = n.nextSibling;
                if (e.removeChild(n), i && i.nodeType === 8)
                    if (n = i.data, n === `/$`) {
                        if (r === 0) {
                            e.removeChild(i), pn(t);
                            return
                        }
                        r--
                    } else n !== `$` && n !== `$?` && n !== `$!` || r++;
                n = i
            } while (n);
            pn(t)
        }

        function Mi(e) {
            for (; e != null; e = e.nextSibling) {
                var t = e.nodeType;
                if (t === 1 || t === 3) break;
                if (t === 8) {
                    if (t = e.data, t === `$` || t === `$!` || t === `$?`) break;
                    if (t === `/$`) return null
                }
            }
            return e
        }

        function Ni(e) {
            e = e.previousSibling;
            for (var t = 0; e;) {
                if (e.nodeType === 8) {
                    var n = e.data;
                    if (n === `$` || n === `$!` || n === `$?`) {
                        if (t === 0) return e;
                        t--
                    } else n === `/$` && t++
                }
                e = e.previousSibling
            }
            return null
        }
        var Pi = Math.random().toString(36).slice(2),
            Fi = `__reactFiber$` + Pi,
            Ii = `__reactProps$` + Pi,
            Li = `__reactContainer$` + Pi,
            Ri = `__reactEvents$` + Pi,
            zi = `__reactListeners$` + Pi,
            Bi = `__reactHandles$` + Pi;

        function Vi(e) {
            var t = e[Fi];
            if (t) return t;
            for (var n = e.parentNode; n;) {
                if (t = n[Li] || n[Fi]) {
                    if (n = t.alternate, t.child !== null || n !== null && n.child !== null)
                        for (e = Ni(e); e !== null;) {
                            if (n = e[Fi]) return n;
                            e = Ni(e)
                        }
                    return t
                }
                e = n, n = e.parentNode
            }
            return null
        }

        function Hi(e) {
            return e = e[Fi] || e[Li], !e || e.tag !== 5 && e.tag !== 6 && e.tag !== 13 && e.tag !== 3 ? null : e
        }

        function Ui(e) {
            if (e.tag === 5 || e.tag === 6) return e.stateNode;
            throw Error(r(33))
        }

        function Wi(e) {
            return e[Ii] || null
        }
        var Gi = [],
            Ki = -1;

        function qi(e) {
            return {
                current: e
            }
        }

        function Ji(e) {
            0 > Ki || (e.current = Gi[Ki], Gi[Ki] = null, Ki--)
        }

        function V(e, t) {
            Ki++, Gi[Ki] = e.current, e.current = t
        }
        var Yi = {},
            Xi = qi(Yi),
            Zi = qi(!1),
            Qi = Yi;

        function $i(e, t) {
            var n = e.type.contextTypes;
            if (!n) return Yi;
            var r = e.stateNode;
            if (r && r.__reactInternalMemoizedUnmaskedChildContext === t) return r.__reactInternalMemoizedMaskedChildContext;
            var i = {},
                a;
            for (a in n) i[a] = t[a];
            return r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = t, e.__reactInternalMemoizedMaskedChildContext = i), i
        }

        function ea(e) {
            return e = e.childContextTypes, e != null
        }

        function ta() {
            Ji(Zi), Ji(Xi)
        }

        function na(e, t, n) {
            if (Xi.current !== Yi) throw Error(r(168));
            V(Xi, t), V(Zi, n)
        }

        function ra(e, t, n) {
            var i = e.stateNode;
            if (t = t.childContextTypes, typeof i.getChildContext != `function`) return n;
            for (var a in i = i.getChildContext(), i)
                if (!(a in t)) throw Error(r(108, I(e) || `Unknown`, a));
            return P({}, n, i)
        }

        function ia(e) {
            return e = (e = e.stateNode) && e.__reactInternalMemoizedMergedChildContext || Yi, Qi = Xi.current, V(Xi, e), V(Zi, Zi.current), !0
        }

        function aa(e, t, n) {
            var i = e.stateNode;
            if (!i) throw Error(r(169));
            n ? (e = ra(e, t, Qi), i.__reactInternalMemoizedMergedChildContext = e, Ji(Zi), Ji(Xi), V(Xi, e)) : Ji(Zi), V(Zi, n)
        }
        var oa = null,
            sa = !1,
            ca = !1;

        function la(e) {
            oa === null ? oa = [e] : oa.push(e)
        }

        function ua(e) {
            sa = !0, la(e)
        }

        function da() {
            if (!ca && oa !== null) {
                ca = !0;
                var e = 0,
                    t = z;
                try {
                    var n = oa;
                    for (z = 1; e < n.length; e++) {
                        var r = n[e];
                        do r = r(!0); while (r !== null)
                    }
                    oa = null, sa = !1
                } catch (t) {
                    throw oa !== null && (oa = oa.slice(e + 1)), pt(yt, da), t
                } finally {
                    z = t, ca = !1
                }
            }
            return null
        }
        var fa = [],
            pa = 0,
            ma = null,
            ha = 0,
            ga = [],
            _a = 0,
            va = null,
            ya = 1,
            ba = ``;

        function xa(e, t) {
            fa[pa++] = ha, fa[pa++] = ma, ma = e, ha = t
        }

        function Sa(e, t, n) {
            ga[_a++] = ya, ga[_a++] = ba, ga[_a++] = va, va = e;
            var r = ya;
            e = ba;
            var i = 32 - Dt(r) - 1;
            r &= ~(1 << i), n += 1;
            var a = 32 - Dt(t) + i;
            if (30 < a) {
                var o = i - i % 5;
                a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, ya = 1 << 32 - Dt(t) + i | n << i | r, ba = a + e
            } else ya = 1 << a | n << i | r, ba = e
        }

        function Ca(e) {
            e.return !== null && (xa(e, 1), Sa(e, 1, 0))
        }

        function wa(e) {
            for (; e === ma;) ma = fa[--pa], fa[pa] = null, ha = fa[--pa], fa[pa] = null;
            for (; e === va;) va = ga[--_a], ga[_a] = null, ba = ga[--_a], ga[_a] = null, ya = ga[--_a], ga[_a] = null
        }
        var Ta = null,
            Ea = null,
            Da = !1,
            Oa = null;

        function ka(e, t) {
            var n = eu(5, null, null, 0);
            n.elementType = `DELETED`, n.stateNode = t, n.return = e, t = e.deletions, t === null ? (e.deletions = [n], e.flags |= 16) : t.push(n)
        }

        function Aa(e, t) {
            switch (e.tag) {
                case 5:
                    var n = e.type;
                    return t = t.nodeType !== 1 || n.toLowerCase() !== t.nodeName.toLowerCase() ? null : t, t === null ? !1 : (e.stateNode = t, Ta = e, Ea = Mi(t.firstChild), !0);
                case 6:
                    return t = e.pendingProps === `` || t.nodeType !== 3 ? null : t, t === null ? !1 : (e.stateNode = t, Ta = e, Ea = null, !0);
                case 13:
                    return t = t.nodeType === 8 ? t : null, t === null ? !1 : (n = va === null ? null : {
                        id: ya,
                        overflow: ba
                    }, e.memoizedState = {
                        dehydrated: t,
                        treeContext: n,
                        retryLane: 1073741824
                    }, n = eu(18, null, null, 0), n.stateNode = t, n.return = e, e.child = n, Ta = e, Ea = null, !0);
                default:
                    return !1
            }
        }

        function ja(e) {
            return (e.mode & 1) != 0 && (e.flags & 128) == 0
        }

        function Ma(e) {
            if (Da) {
                var t = Ea;
                if (t) {
                    var n = t;
                    if (!Aa(e, t)) {
                        if (ja(e)) throw Error(r(418));
                        t = Mi(n.nextSibling);
                        var i = Ta;
                        t && Aa(e, t) ? ka(i, n) : (e.flags = e.flags & -4097 | 2, Da = !1, Ta = e)
                    }
                } else {
                    if (ja(e)) throw Error(r(418));
                    e.flags = e.flags & -4097 | 2, Da = !1, Ta = e
                }
            }
        }

        function Na(e) {
            for (e = e.return; e !== null && e.tag !== 5 && e.tag !== 3 && e.tag !== 13;) e = e.return;
            Ta = e
        }

        function Pa(e) {
            if (e !== Ta) return !1;
            if (!Da) return Na(e), Da = !0, !1;
            var t;
            if ((t = e.tag !== 3) && !(t = e.tag !== 5) && (t = e.type, t = t !== `head` && t !== `body` && !Ti(e.type, e.memoizedProps)), t && = Ea) {
                if (ja(e)) throw Fa(), Error(r(418));
                for (; t;) ka(e, t), t = Mi(t.nextSibling)
            }
            if (Na(e), e.tag === 13) {
                if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(r(317));
                a: {
                    for (e = e.nextSibling, t = 0; e;) {
                        if (e.nodeType === 8) {
                            var n = e.data;
                            if (n === `/$`) {
                                if (t === 0) {
                                    Ea = Mi(e.nextSibling);
                                    break a
                                }
                                t--
                            } else n !== `$` && n !== `$!` && n !== `$?` || t++
                        }
                        e = e.nextSibling
                    }
                    Ea = null
                }
            } else Ea = Ta ? Mi(e.stateNode.nextSibling) : null;
            return !0
        }

        function Fa() {
            for (var e = Ea; e;) e = Mi(e.nextSibling)
        }

        function Ia() {
            Ea = Ta = null, Da = !1
        }

        function La(e) {
            Oa === null ? Oa = [e] : Oa.push(e)
        }
        var Ra = S.ReactCurrentBatchConfig;

        function za(e, t, n) {
            if (e = n.ref, e !== null && typeof e != `function` && typeof e != `object`) {
                if (n._owner) {
                    if (n = n._owner, n) {
                        if (n.tag !== 1) throw Error(r(309));
                        var i = n.stateNode
                    }
                    if (!i) throw Error(r(147, e));
                    var a = i,
                        o = `` + e;
                    return t !== null && t.ref !== null && typeof t.ref == `function` && t.ref._stringRef === o ? t.ref : (t = function(e) {
                        var t = a.refs;
                        e === null ? delete t[o] : t[o] = e
                    }, t._stringRef = o, t)
                }
                if (typeof e != `string`) throw Error(r(284));
                if (!n._owner) throw Error(r(290, e))
            }
            return e
        }

        function Ba(e, t) {
            throw e = Object.prototype.toString.call(t), Error(r(31, e === `[object Object]` ? `object with keys {` + Object.keys(t).join(`, `) + `}` : e))
        }

        function Va(e) {
            var t = e._init;
            return t(e._payload)
        }

        function Ha(e) {
            function t(t, n) {
                if (e) {
                    var r = t.deletions;
                    r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n)
                }
            }

            function n(n, r) {
                if (!e) return null;
                for (; r !== null;) t(n, r), r = r.sibling;
                return null
            }

            function i(e, t) {
                for (e = new Map; t !== null;) t.key === null ? e.set(t.index, t) : e.set(t.key, t), t = t.sibling;
                return e
            }

            function a(e, t) {
                return e = ru(e, t), e.index = 0, e.sibling = null, e
            }

            function o(t, n, r) {
                return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 2, n) : (r = r.index, r < n ? (t.flags |= 2, n) : r)) : (t.flags |= 1048576, n)
            }

            function s(t) {
                return e && t.alternate === null && (t.flags |= 2), t
            }

            function c(e, t, n, r) {
                return t === null || t.tag !== 6 ? (t = su(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t)
            }

            function l(e, t, n, r) {
                var i = n.type;
                return i === T ? d(e, t, n.props.children, r, n.key) : t !== null && (t.elementType === i || typeof i == `object` && i && i.$$typeof === M && Va(i) === t.type) ? (r = a(t, n.props), r.ref = za(e, t, n), r.return = e, r) : (r = iu(n.type, n.key, n.props, null, e.mode, r), r.ref = za(e, t, n), r.return = e, r)
            }

            function u(e, t, n, r) {
                return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = cu(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t)
            }

            function d(e, t, n, r, i) {
                return t === null || t.tag !== 7 ? (t = au(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t)
            }

            function f(e, t, n) {
                if (typeof t == `string` && t !== `` || typeof t == `number`) return t = su(`` + t, e.mode, n), t.return = e, t;
                if (typeof t == `object` && t) {
                    switch (t.$$typeof) {
                        case C:
                            return n = iu(t.type, t.key, t.props, null, e.mode, n), n.ref = za(e, null, t), n.return = e, n;
                        case w:
                            return t = cu(t, e.mode, n), t.return = e, t;
                        case M:
                            var r = t._init;
                            return f(e, r(t._payload), n)
                    }
                    if (xe(t) || N(t)) return t = au(t, e.mode, n, null), t.return = e, t;
                    Ba(e, t)
                }
                return null
            }

            function p(e, t, n, r) {
                var i = t === null ? null : t.key;
                if (typeof n == `string` && n !== `` || typeof n == `number`) return i === null ? c(e, t, `` + n, r) : null;
                if (typeof n == `object` && n) {
                    switch (n.$$typeof) {
                        case C:
                            return n.key === i ? l(e, t, n, r) : null;
                        case w:
                            return n.key === i ? u(e, t, n, r) : null;
                        case M:
                            return i = n._init, p(e, t, i(n._payload), r)
                    }
                    if (xe(n) || N(n)) return i === null ? d(e, t, n, r, null) : null;
                    Ba(e, n)
                }
                return null
            }

            function m(e, t, n, r, i) {
                if (typeof r == `string` && r !== `` || typeof r == `number`) return e = e.get(n) || null, c(t, e, `` + r, i);
                if (typeof r == `object` && r) {
                    switch (r.$$typeof) {
                        case C:
                            return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
                        case w:
                            return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
                        case M:
                            var a = r._init;
                            return m(e, t, n, a(r._payload), i)
                    }
                    if (xe(r) || N(r)) return e = e.get(n) || null, d(t, e, r, i, null);
                    Ba(t, r)
                }
                return null
            }

            function h(r, a, s, c) {
                for (var l = null, u = null, d = a, h = a = 0, g = null; d !== null && h < s.length; h++) {
                    d.index > h ? (g = d, d = null) : g = d.sibling;
                    var _ = p(r, d, s[h], c);
                    if (_ === null) {
                        d === null && (d = g);
                        break
                    }
                    e && d && _.alternate === null && t(r, d), a = o(_, a, h), u === null ? l = _ : u.sibling = _, u = _, d = g
                }
                if (h === s.length) return n(r, d), Da && xa(r, h), l;
                if (d === null) {
                    for (; h < s.length; h++) d = f(r, s[h], c), d !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
                    return Da && xa(r, h), l
                }
                for (d = i(r, d); h < s.length; h++) g = m(d, r, h, s[h], c), g !== null && (e && g.alternate !== null && d.delete(g.key === null ? h : g.key), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
                return e && d.forEach(function(e) {
                    return t(r, e)
                }), Da && xa(r, h), l
            }

            function g(a, s, c, l) {
                var u = N(c);
                if (typeof u != `function`) throw Error(r(150));
                if (c = u.call(c), c == null) throw Error(r(151));
                for (var d = u = null, h = s, g = s = 0, _ = null, v = c.next(); h !== null && !v.done; g++, v = c.next()) {
                    h.index > g ? (_ = h, h = null) : _ = h.sibling;
                    var y = p(a, h, v.value, l);
                    if (y === null) {
                        h === null && (h = _);
                        break
                    }
                    e && h && y.alternate === null && t(a, h), s = o(y, s, g), d === null ? u = y : d.sibling = y, d = y, h = _
                }
                if (v.done) return n(a, h), Da && xa(a, g), u;
                if (h === null) {
                    for (; !v.done; g++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
                    return Da && xa(a, g), u
                }
                for (h = i(a, h); !v.done; g++, v = c.next()) v = m(h, a, g, v.value, l), v !== null && (e && v.alternate !== null && h.delete(v.key === null ? g : v.key), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
                return e && h.forEach(function(e) {
                    return t(a, e)
                }), Da && xa(a, g), u
            }

            function _(e, r, i, o) {
                if (typeof i == `object` && i && i.type === T && i.key === null && (i = i.props.children), typeof i == `object` && i) {
                    switch (i.$$typeof) {
                        case C:
                            a: {
                                for (var c = i.key, l = r; l !== null;) {
                                    if (l.key === c) {
                                        if (c = i.type, c === T) {
                                            if (l.tag === 7) {
                                                n(e, l.sibling), r = a(l, i.props.children), r.return = e, e = r;
                                                break a
                                            }
                                        } else if (l.elementType === c || typeof c == `object` && c && c.$$typeof === M && Va(c) === l.type) {
                                            n(e, l.sibling), r = a(l, i.props), r.ref = za(e, l, i), r.return = e, e = r;
                                            break a
                                        }
                                        n(e, l);
                                        break
                                    } else t(e, l);
                                    l = l.sibling
                                }
                                i.type === T ? (r = au(i.props.children, e.mode, o, i.key), r.return = e, e = r) : (o = iu(i.type, i.key, i.props, null, e.mode, o), o.ref = za(e, r, i), o.return = e, e = o)
                            }
                            return s(e);
                        case w:
                            a: {
                                for (l = i.key; r !== null;) {
                                    if (r.key === l)
                                        if (r.tag === 4 && r.stateNode.containerInfo === i.containerInfo && r.stateNode.implementation === i.implementation) {
                                            n(e, r.sibling), r = a(r, i.children || []), r.return = e, e = r;
                                            break a
                                        } else {
                                            n(e, r);
                                            break
                                        }
                                    else t(e, r);
                                    r = r.sibling
                                }
                                r = cu(i, e.mode, o),
                                r.return = e,
                                e = r
                            }
                            return s(e);
                        case M:
                            return l = i._init, _(e, r, l(i._payload), o)
                    }
                    if (xe(i)) return h(e, r, i, o);
                    if (N(i)) return g(e, r, i, o);
                    Ba(e, i)
                }
                return typeof i == `string` && i !== `` || typeof i == `number` ? (i = `` + i, r !== null && r.tag === 6 ? (n(e, r.sibling), r = a(r, i), r.return = e, e = r) : (n(e, r), r = su(i, e.mode, o), r.return = e, e = r), s(e)) : n(e, r)
            }
            return _
        }
        var Ua = Ha(!0),
            Wa = Ha(!1),
            Ga = qi(null),
            Ka = null,
            qa = null,
            Ja = null;

        function Ya() {
            Ja = qa = Ka = null
        }

        function Xa(e) {
            var t = Ga.current;
            Ji(Ga), e._currentValue = t
        }

        function Za(e, t, n) {
            for (; e !== null;) {
                var r = e.alternate;
                if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
                e = e.return
            }
        }

        function Qa(e, t) {
            Ka = e, Ja = qa = null, e = e.dependencies, e !== null && e.firstContext !== null && ((e.lanes & t) !== 0 && (Vs = !0), e.firstContext = null)
        }

        function $a(e) {
            var t = e._currentValue;
            if (Ja !== e)
                if (e = {
                        context: e,
                        memoizedValue: t,
                        next: null
                    }, qa === null) {
                    if (Ka === null) throw Error(r(308));
                    qa = e, Ka.dependencies = {
                        lanes: 0,
                        firstContext: e
                    }
                } else qa = qa.next = e;
            return t
        }
        var eo = null;

        function to(e) {
            eo === null ? eo = [e] : eo.push(e)
        }

        function no(e, t, n, r) {
            var i = t.interleaved;
            return i === null ? (n.next = n, to(t)) : (n.next = i.next, i.next = n), t.interleaved = n, H(e, r)
        }

        function H(e, t) {
            e.lanes |= t;
            var n = e.alternate;
            for (n !== null && (n.lanes |= t), n = e, e = e.return; e !== null;) e.childLanes |= t, n = e.alternate, n !== null && (n.childLanes |= t), n = e, e = e.return;
            return n.tag === 3 ? n.stateNode : null
        }
        var ro = !1;

        function io(e) {
            e.updateQueue = {
                baseState: e.memoizedState,
                firstBaseUpdate: null,
                lastBaseUpdate: null,
                shared: {
                    pending: null,
                    interleaved: null,
                    lanes: 0
                },
                effects: null
            }
        }

        function ao(e, t) {
            e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
                baseState: e.baseState,
                firstBaseUpdate: e.firstBaseUpdate,
                lastBaseUpdate: e.lastBaseUpdate,
                shared: e.shared,
                effects: e.effects
            })
        }

        function oo(e, t) {
            return {
                eventTime: e,
                lane: t,
                tag: 0,
                payload: null,
                callback: null,
                next: null
            }
        }

        function so(e, t, n) {
            var r = e.updateQueue;
            if (r === null) return null;
            if (r = r.shared, G & 2) {
                var i = r.pending;
                return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, H(e, n)
            }
            return i = r.interleaved, i === null ? (t.next = t, to(r)) : (t.next = i.next, i.next = t), r.interleaved = t, H(e, n)
        }

        function co(e, t, n) {
            if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194240)) {
                var r = t.lanes;
                r &= e.pendingLanes, n |= r, t.lanes = n, Ht(e, n)
            }
        }

        function lo(e, t) {
            var n = e.updateQueue,
                r = e.alternate;
            if (r !== null && (r = r.updateQueue, n === r)) {
                var i = null,
                    a = null;
                if (n = n.firstBaseUpdate, n !== null) {
                    do {
                        var o = {
                            eventTime: n.eventTime,
                            lane: n.lane,
                            tag: n.tag,
                            payload: n.payload,
                            callback: n.callback,
                            next: null
                        };
                        a === null ? i = a = o : a = a.next = o, n = n.next
                    } while (n !== null);
                    a === null ? i = a = t : a = a.next = t
                } else i = a = t;
                n = {
                    baseState: r.baseState,
                    firstBaseUpdate: i,
                    lastBaseUpdate: a,
                    shared: r.shared,
                    effects: r.effects
                }, e.updateQueue = n;
                return
            }
            e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t
        }

        function uo(e, t, n, r) {
            var i = e.updateQueue;
            ro = !1;
            var a = i.firstBaseUpdate,
                o = i.lastBaseUpdate,
                s = i.shared.pending;
            if (s !== null) {
                i.shared.pending = null;
                var c = s,
                    l = c.next;
                c.next = null, o === null ? a = l : o.next = l, o = c;
                var u = e.alternate;
                u !== null && (u = u.updateQueue, s = u.lastBaseUpdate, s !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c))
            }
            if (a !== null) {
                var d = i.baseState;
                o = 0, u = l = c = null, s = a;
                do {
                    var f = s.lane,
                        p = s.eventTime;
                    if ((r & f) === f) {
                        u !== null && (u = u.next = {
                            eventTime: p,
                            lane: 0,
                            tag: s.tag,
                            payload: s.payload,
                            callback: s.callback,
                            next: null
                        });
                        a: {
                            var m = e,
                                h = s;
                            switch (f = t, p = n, h.tag) {
                                case 1:
                                    if (m = h.payload, typeof m == `function`) {
                                        d = m.call(p, d, f);
                                        break a
                                    }
                                    d = m;
                                    break a;
                                case 3:
                                    m.flags = m.flags & -65537 | 128;
                                case 0:
                                    if (m = h.payload, f = typeof m == `function` ? m.call(p, d, f) : m, f == null) break a;
                                    d = P({}, d, f);
                                    break a;
                                case 2:
                                    ro = !0
                            }
                        }
                        s.callback !== null && s.lane !== 0 && (e.flags |= 64, f = i.effects, f === null ? i.effects = [s] : f.push(s))
                    } else p = {
                        eventTime: p,
                        lane: f,
                        tag: s.tag,
                        payload: s.payload,
                        callback: s.callback,
                        next: null
                    }, u === null ? (l = u = p, c = d) : u = u.next = p, o |= f;
                    if (s = s.next, s === null) {
                        if (s = i.shared.pending, s === null) break;
                        f = s, s = f.next, f.next = null, i.lastBaseUpdate = f, i.shared.pending = null
                    }
                } while (1);
                if (u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, t = i.shared.interleaved, t !== null) {
                    i = t;
                    do o |= i.lane, i = i.next; while (i !== t)
                } else a === null && (i.shared.lanes = 0);
                nl |= o, e.lanes = o, e.memoizedState = d
            }
        }

        function fo(e, t, n) {
            if (e = t.effects, t.effects = null, e !== null)
                for (t = 0; t < e.length; t++) {
                    var i = e[t],
                        a = i.callback;
                    if (a !== null) {
                        if (i.callback = null, i = n, typeof a != `function`) throw Error(r(191, a));
                        a.call(i)
                    }
                }
        }
        var po = {},
            mo = qi(po),
            ho = qi(po),
            go = qi(po);

        function _o(e) {
            if (e === po) throw Error(r(174));
            return e
        }

        function vo(e, t) {
            switch (V(go, t), V(ho, e), V(mo, po), e = t.nodeType, e) {
                case 9:
                case 11:
                    t = (t = t.documentElement) ? t.namespaceURI : Oe(null, ``);
                    break;
                default:
                    e = e === 8 ? t.parentNode : t, t = e.namespaceURI || null, e = e.tagName, t = Oe(t, e)
            }
            Ji(mo), V(mo, t)
        }

        function yo() {
            Ji(mo), Ji(ho), Ji(go)
        }

        function bo(e) {
            _o(go.current);
            var t = _o(mo.current),
                n = Oe(t, e.type);
            t !== n && (V(ho, e), V(mo, n))
        }

        function xo(e) {
            ho.current === e && (Ji(mo), Ji(ho))
        }
        var So = qi(0);

        function Co(e) {
            for (var t = e; t !== null;) {
                if (t.tag === 13) {
                    var n = t.memoizedState;
                    if (n !== null && (n = n.dehydrated, n === null || n.data === `$?` || n.data === `$!`)) return t
                } else if (t.tag === 19 && t.memoizedProps.revealOrder !== void 0) {
                    if (t.flags & 128) return t
                } else if (t.child !== null) {
                    t.child.return = t, t = t.child;
                    continue
                }
                if (t === e) break;
                for (; t.sibling === null;) {
                    if (t.return === null || t.return === e) return null;
                    t = t.return
                }
                t.sibling.return = t.return, t = t.sibling
            }
            return null
        }
        var wo = [];

        function To() {
            for (var e = 0; e < wo.length; e++) wo[e]._workInProgressVersionPrimary = null;
            wo.length = 0
        }
        var Eo = S.ReactCurrentDispatcher,
            Do = S.ReactCurrentBatchConfig,
            Oo = 0,
            ko = null,
            Ao = null,
            jo = null,
            Mo = !1,
            No = !1,
            Po = 0,
            Fo = 0;

        function Io() {
            throw Error(r(321))
        }

        function Lo(e, t) {
            if (t === null) return !1;
            for (var n = 0; n < t.length && n < e.length; n++)
                if (!jr(e[n], t[n])) return !1;
            return !0
        }

        function Ro(e, t, n, i, a, o) {
            if (Oo = o, ko = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, Eo.current = e === null || e.memoizedState === null ? xs : Ss, e = n(i, a), No) {
                o = 0;
                do {
                    if (No = !1, Po = 0, 25 <= o) throw Error(r(301));
                    o += 1, jo = Ao = null, t.updateQueue = null, Eo.current = Cs, e = n(i, a)
                } while (No)
            }
            if (Eo.current = bs, t = Ao !== null && Ao.next !== null, Oo = 0, jo = Ao = ko = null, Mo = !1, t) throw Error(r(300));
            return e
        }

        function zo() {
            var e = Po !== 0;
            return Po = 0, e
        }

        function Bo() {
            var e = {
                memoizedState: null,
                baseState: null,
                baseQueue: null,
                queue: null,
                next: null
            };
            return jo === null ? ko.memoizedState = jo = e : jo = jo.next = e, jo
        }

        function Vo() {
            if (Ao === null) {
                var e = ko.alternate;
                e = e === null ? null : e.memoizedState
            } else e = Ao.next;
            var t = jo === null ? ko.memoizedState : jo.next;
            if (t !== null) jo = t, Ao = e;
            else {
                if (e === null) throw Error(r(310));
                Ao = e, e = {
                    memoizedState: Ao.memoizedState,
                    baseState: Ao.baseState,
                    baseQueue: Ao.baseQueue,
                    queue: Ao.queue,
                    next: null
                }, jo === null ? ko.memoizedState = jo = e : jo = jo.next = e
            }
            return jo
        }

        function Ho(e, t) {
            return typeof t == `function` ? t(e) : t
        }

        function Uo(e) {
            var t = Vo(),
                n = t.queue;
            if (n === null) throw Error(r(311));
            n.lastRenderedReducer = e;
            var i = Ao,
                a = i.baseQueue,
                o = n.pending;
            if (o !== null) {
                if (a !== null) {
                    var s = a.next;
                    a.next = o.next, o.next = s
                }
                i.baseQueue = a = o, n.pending = null
            }
            if (a !== null) {
                o = a.next, i = i.baseState;
                var c = s = null,
                    l = null,
                    u = o;
                do {
                    var d = u.lane;
                    if ((Oo & d) === d) l !== null && (l = l.next = {
                        lane: 0,
                        action: u.action,
                        hasEagerState: u.hasEagerState,
                        eagerState: u.eagerState,
                        next: null
                    }), i = u.hasEagerState ? u.eagerState : e(i, u.action);
                    else {
                        var f = {
                            lane: d,
                            action: u.action,
                            hasEagerState: u.hasEagerState,
                            eagerState: u.eagerState,
                            next: null
                        };
                        l === null ? (c = l = f, s = i) : l = l.next = f, ko.lanes |= d, nl |= d
                    }
                    u = u.next
                } while (u !== null && u !== o);
                l === null ? s = i : l.next = c, jr(i, t.memoizedState) || (Vs = !0), t.memoizedState = i, t.baseState = s, t.baseQueue = l, n.lastRenderedState = i
            }
            if (e = n.interleaved, e !== null) {
                a = e;
                do o = a.lane, ko.lanes |= o, nl |= o, a = a.next; while (a !== e)
            } else a === null && (n.lanes = 0);
            return [t.memoizedState, n.dispatch]
        }

        function Wo(e) {
            var t = Vo(),
                n = t.queue;
            if (n === null) throw Error(r(311));
            n.lastRenderedReducer = e;
            var i = n.dispatch,
                a = n.pending,
                o = t.memoizedState;
            if (a !== null) {
                n.pending = null;
                var s = a = a.next;
                do o = e(o, s.action), s = s.next; while (s !== a);
                jr(o, t.memoizedState) || (Vs = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o
            }
            return [o, i]
        }

        function Go() {}

        function Ko(e, t) {
            var n = ko,
                i = Vo(),
                a = t(),
                o = !jr(i.memoizedState, a);
            if (o && (i.memoizedState = a, Vs = !0), i = i.queue, is(Yo.bind(null, n, i, e), [e]), i.getSnapshot !== t || o || jo !== null && jo.memoizedState.tag & 1) {
                if (n.flags |= 2048, $o(9, Jo.bind(null, n, i, a, t), void 0, null), Yc === null) throw Error(r(349));
                Oo & 30 || qo(n, t, a)
            }
            return a
        }

        function qo(e, t, n) {
            e.flags |= 16384, e = {
                getSnapshot: t,
                value: n
            }, t = ko.updateQueue, t === null ? (t = {
                lastEffect: null,
                stores: null
            }, ko.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e))
        }

        function Jo(e, t, n, r) {
            t.value = n, t.getSnapshot = r, Xo(t) && Zo(e)
        }

        function Yo(e, t, n) {
            return n(function() {
                Xo(t) && Zo(e)
            })
        }

        function Xo(e) {
            var t = e.getSnapshot;
            e = e.value;
            try {
                var n = t();
                return !jr(e, n)
            } catch {
                return !0
            }
        }

        function Zo(e) {
            var t = H(e, 1);
            t !== null && Sl(t, e, 1, -1)
        }

        function Qo(e) {
            var t = Bo();
            return typeof e == `function` && (e = e()), t.memoizedState = t.baseState = e, e = {
                pending: null,
                interleaved: null,
                lanes: 0,
                dispatch: null,
                lastRenderedReducer: Ho,
                lastRenderedState: e
            }, t.queue = e, e = e.dispatch = gs.bind(null, ko, e), [t.memoizedState, e]
        }

        function $o(e, t, n, r) {
            return e = {
                tag: e,
                create: t,
                destroy: n,
                deps: r,
                next: null
            }, t = ko.updateQueue, t === null ? (t = {
                lastEffect: null,
                stores: null
            }, ko.updateQueue = t, t.lastEffect = e.next = e) : (n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e)), e
        }

        function es() {
            return Vo().memoizedState
        }

        function ts(e, t, n, r) {
            var i = Bo();
            ko.flags |= e, i.memoizedState = $o(1 | t, n, void 0, r === void 0 ? null : r)
        }

        function ns(e, t, n, r) {
            var i = Vo();
            r = r === void 0 ? null : r;
            var a = void 0;
            if (Ao !== null) {
                var o = Ao.memoizedState;
                if (a = o.destroy, r !== null && Lo(r, o.deps)) {
                    i.memoizedState = $o(t, n, a, r);
                    return
                }
            }
            ko.flags |= e, i.memoizedState = $o(1 | t, n, a, r)
        }

        function rs(e, t) {
            return ts(8390656, 8, e, t)
        }

        function is(e, t) {
            return ns(2048, 8, e, t)
        }

        function as(e, t) {
            return ns(4, 2, e, t)
        }

        function os(e, t) {
            return ns(4, 4, e, t)
        }

        function ss(e, t) {
            if (typeof t == `function`) return e = e(), t(e),
                function() {
                    t(null)
                };
            if (t != null) return e = e(), t.current = e,
                function() {
                    t.current = null
                }
        }

        function cs(e, t, n) {
            return n = n == null ? null : n.concat([e]), ns(4, 4, ss.bind(null, t, e), n)
        }

        function ls() {}

        function us(e, t) {
            var n = Vo();
            t = t === void 0 ? null : t;
            var r = n.memoizedState;
            return r !== null && t !== null && Lo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e)
        }

        function ds(e, t) {
            var n = Vo();
            t = t === void 0 ? null : t;
            var r = n.memoizedState;
            return r !== null && t !== null && Lo(t, r[1]) ? r[0] : (e = e(), n.memoizedState = [e, t], e)
        }

        function fs(e, t, n) {
            return Oo & 21 ? (jr(n, t) || (n = Rt(), ko.lanes |= n, nl |= n, e.baseState = !0), t) : (e.baseState && (e.baseState = !1, Vs = !0), e.memoizedState = n)
        }

        function ps(e, t) {
            var n = z;
            z = n !== 0 && 4 > n ? n : 4, e(!0);
            var r = Do.transition;
            Do.transition = {};
            try {
                e(!1), t()
            } finally {
                z = n, Do.transition = r
            }
        }

        function ms() {
            return Vo().memoizedState
        }

        function hs(e, t, n) {
            var r = xl(e);
            if (n = {
                    lane: r,
                    action: n,
                    hasEagerState: !1,
                    eagerState: null,
                    next: null
                }, _s(e)) vs(t, n);
            else if (n = no(e, t, n, r), n !== null) {
                var i = bl();
                Sl(n, e, r, i), ys(n, t, r)
            }
        }

        function gs(e, t, n) {
            var r = xl(e),
                i = {
                    lane: r,
                    action: n,
                    hasEagerState: !1,
                    eagerState: null,
                    next: null
                };
            if (_s(e)) vs(t, i);
            else {
                var a = e.alternate;
                if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
                    var o = t.lastRenderedState,
                        s = a(o, n);
                    if (i.hasEagerState = !0, i.eagerState = s, jr(s, o)) {
                        var c = t.interleaved;
                        c === null ? (i.next = i, to(t)) : (i.next = c.next, c.next = i), t.interleaved = i;
                        return
                    }
                } catch {}
                n = no(e, t, i, r), n !== null && (i = bl(), Sl(n, e, r, i), ys(n, t, r))
            }
        }

        function _s(e) {
            var t = e.alternate;
            return e === ko || t !== null && t === ko
        }

        function vs(e, t) {
            No = Mo = !0;
            var n = e.pending;
            n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t
        }

        function ys(e, t, n) {
            if (n & 4194240) {
                var r = t.lanes;
                r &= e.pendingLanes, n |= r, t.lanes = n, Ht(e, n)
            }
        }
        var bs = {
                readContext: $a,
                useCallback: Io,
                useContext: Io,
                useEffect: Io,
                useImperativeHandle: Io,
                useInsertionEffect: Io,
                useLayoutEffect: Io,
                useMemo: Io,
                useReducer: Io,
                useRef: Io,
                useState: Io,
                useDebugValue: Io,
                useDeferredValue: Io,
                useTransition: Io,
                useMutableSource: Io,
                useSyncExternalStore: Io,
                useId: Io,
                unstable_isNewReconciler: !1
            },
            xs = {
                readContext: $a,
                useCallback: function(e, t) {
                    return Bo().memoizedState = [e, t === void 0 ? null : t], e
                },
                useContext: $a,
                useEffect: rs,
                useImperativeHandle: function(e, t, n) {
                    return n = n == null ? null : n.concat([e]), ts(4194308, 4, ss.bind(null, t, e), n)
                },
                useLayoutEffect: function(e, t) {
                    return ts(4194308, 4, e, t)
                },
                useInsertionEffect: function(e, t) {
                    return ts(4, 2, e, t)
                },
                useMemo: function(e, t) {
                    var n = Bo();
                    return t = t === void 0 ? null : t, e = e(), n.memoizedState = [e, t], e
                },
                useReducer: function(e, t, n) {
                    var r = Bo();
                    return t = n === void 0 ? t : n(t), r.memoizedState = r.baseState = t, e = {
                        pending: null,
                        interleaved: null,
                        lanes: 0,
                        dispatch: null,
                        lastRenderedReducer: e,
                        lastRenderedState: t
                    }, r.queue = e, e = e.dispatch = hs.bind(null, ko, e), [r.memoizedState, e]
                },
                useRef: function(e) {
                    var t = Bo();
                    return e = {
                        current: e
                    }, t.memoizedState = e
                },
                useState: Qo,
                useDebugValue: ls,
                useDeferredValue: function(e) {
                    return Bo().memoizedState = e
                },
                useTransition: function() {
                    var e = Qo(!1),
                        t = e[0];
                    return e = ps.bind(null, e[1]), Bo().memoizedState = e, [t, e]
                },
                useMutableSource: function() {},
                useSyncExternalStore: function(e, t, n) {
                    var i = ko,
                        a = Bo();
                    if (Da) {
                        if (n === void 0) throw Error(r(407));
                        n = n()
                    } else {
                        if (n = t(), Yc === null) throw Error(r(349));
                        Oo & 30 || qo(i, t, n)
                    }
                    a.memoizedState = n;
                    var o = {
                        value: n,
                        getSnapshot: t
                    };
                    return a.queue = o, rs(Yo.bind(null, i, o, e), [e]), i.flags |= 2048, $o(9, Jo.bind(null, i, o, n, t), void 0, null), n
                },
                useId: function() {
                    var e = Bo(),
                        t = Yc.identifierPrefix;
                    if (Da) {
                        var n = ba,
                            r = ya;
                        n = (r & ~(1 << 32 - Dt(r) - 1)).toString(32) + n, t = `:` + t + `R` + n, n = Po++, 0 < n && (t += `H` + n.toString(32)), t += `:`
                    } else n = Fo++, t = `:` + t + `r` + n.toString(32) + `:`;
                    return e.memoizedState = t
                },
                unstable_isNewReconciler: !1
            },
            Ss = {
                readContext: $a,
                useCallback: us,
                useContext: $a,
                useEffect: is,
                useImperativeHandle: cs,
                useInsertionEffect: as,
                useLayoutEffect: os,
                useMemo: ds,
                useReducer: Uo,
                useRef: es,
                useState: function() {
                    return Uo(Ho)
                },
                useDebugValue: ls,
                useDeferredValue: function(e) {
                    return fs(Vo(), Ao.memoizedState, e)
                },
                useTransition: function() {
                    return [Uo(Ho)[0], Vo().memoizedState]
                },
                useMutableSource: Go,
                useSyncExternalStore: Ko,
                useId: ms,
                unstable_isNewReconciler: !1
            },
            Cs = {
                readContext: $a,
                useCallback: us,
                useContext: $a,
                useEffect: is,
                useImperativeHandle: cs,
                useInsertionEffect: as,
                useLayoutEffect: os,
                useMemo: ds,
                useReducer: Wo,
                useRef: es,
                useState: function() {
                    return Wo(Ho)
                },
                useDebugValue: ls,
                useDeferredValue: function(e) {
                    var t = Vo();
                    return Ao === null ? t.memoizedState = e : fs(t, Ao.memoizedState, e)
                },
                useTransition: function() {
                    return [Wo(Ho)[0], Vo().memoizedState]
                },
                useMutableSource: Go,
                useSyncExternalStore: Ko,
                useId: ms,
                unstable_isNewReconciler: !1
            };

        function ws(e, t) {
            if (e && e.defaultProps) {
                for (var n in t = P({}, t), e = e.defaultProps, e) t[n] === void 0 && (t[n] = e[n]);
                return t
            }
            return t
        }

        function Ts(e, t, n, r) {
            t = e.memoizedState, n = n(r, t), n = n == null ? t : P({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n)
        }
        var Es = {
            isMounted: function(e) {
                return (e = e._reactInternals) ? st(e) === e : !1
            },
            enqueueSetState: function(e, t, n) {
                e = e._reactInternals;
                var r = bl(),
                    i = xl(e),
                    a = oo(r, i);
                a.payload = t, n != null && (a.callback = n), t = so(e, a, i), t !== null && (Sl(t, e, i, r), co(t, e, i))
            },
            enqueueReplaceState: function(e, t, n) {
                e = e._reactInternals;
                var r = bl(),
                    i = xl(e),
                    a = oo(r, i);
                a.tag = 1, a.payload = t, n != null && (a.callback = n), t = so(e, a, i), t !== null && (Sl(t, e, i, r), co(t, e, i))
            },
            enqueueForceUpdate: function(e, t) {
                e = e._reactInternals;
                var n = bl(),
                    r = xl(e),
                    i = oo(n, r);
                i.tag = 2, t != null && (i.callback = t), t = so(e, i, r), t !== null && (Sl(t, e, r, n), co(t, e, r))
            }
        };

        function Ds(e, t, n, r, i, a, o) {
            return e = e.stateNode, typeof e.shouldComponentUpdate == `function` ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Mr(n, r) || !Mr(i, a) : !0
        }

        function Os(e, t, n) {
            var r = !1,
                i = Yi,
                a = t.contextType;
            return typeof a == `object` && a ? a = $a(a) : (i = ea(t) ? Qi : Xi.current, r = t.contextTypes, a = (r = r != null) ? $i(e, i) : Yi), t = new t(n, a), e.memoizedState = t.state !== null && t.state !== void 0 ? t.state : null, t.updater = Es, e.stateNode = t, t._reactInternals = e, r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = i, e.__reactInternalMemoizedMaskedChildContext = a), t
        }

        function ks(e, t, n, r) {
            e = t.state, typeof t.componentWillReceiveProps == `function` && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == `function` && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && Es.enqueueReplaceState(t, t.state, null)
        }

        function As(e, t, n, r) {
            var i = e.stateNode;
            i.props = n, i.state = e.memoizedState, i.refs = {}, io(e);
            var a = t.contextType;
            typeof a == `object` && a ? i.context = $a(a) : (a = ea(t) ? Qi : Xi.current, i.context = $i(e, a)), i.state = e.memoizedState, a = t.getDerivedStateFromProps, typeof a == `function` && (Ts(e, t, a, n), i.state = e.memoizedState), typeof t.getDerivedStateFromProps == `function` || typeof i.getSnapshotBeforeUpdate == `function` || typeof i.UNSAFE_componentWillMount != `function` && typeof i.componentWillMount != `function` || (t = i.state, typeof i.componentWillMount == `function` && i.componentWillMount(), typeof i.UNSAFE_componentWillMount == `function` && i.UNSAFE_componentWillMount(), t !== i.state && Es.enqueueReplaceState(i, i.state, null), uo(e, n, i, r), i.state = e.memoizedState), typeof i.componentDidMount == `function` && (e.flags |= 4194308)
        }

        function js(e, t) {
            try {
                var n = ``,
                    r = t;
                do n += se(r), r = r.return; while (r);
                var i = n
            } catch (e) {
                i = `
Error generating stack: ` + e.message + `
` + e.stack
            }
            return {
                value: e,
                source: t,
                stack: i,
                digest: null
            }
        }

        function Ms(e, t, n) {
            return {
                value: e,
                source: null,
                stack: n ? ? null,
                digest: t ? ? null
            }
        }

        function Ns(e, t) {
            try {
                console.error(t.value)
            } catch (e) {
                setTimeout(function() {
                    throw e
                })
            }
        }
        var Ps = typeof WeakMap == `function` ? WeakMap : Map;

        function Fs(e, t, n) {
            n = oo(-1, n), n.tag = 3, n.payload = {
                element: null
            };
            var r = t.value;
            return n.callback = function() {
                ul || (ul = !0, dl = r), Ns(e, t)
            }, n
        }

        function Is(e, t, n) {
            n = oo(-1, n), n.tag = 3;
            var r = e.type.getDerivedStateFromError;
            if (typeof r == `function`) {
                var i = t.value;
                n.payload = function() {
                    return r(i)
                }, n.callback = function() {
                    Ns(e, t)
                }
            }
            var a = e.stateNode;
            return a !== null && typeof a.componentDidCatch == `function` && (n.callback = function() {
                Ns(e, t), typeof r != `function` && (fl === null ? fl = new Set([this]) : fl.add(this));
                var n = t.stack;
                this.componentDidCatch(t.value, {
                    componentStack: n === null ? `` : n
                })
            }), n
        }

        function Ls(e, t, n) {
            var r = e.pingCache;
            if (r === null) {
                r = e.pingCache = new Ps;
                var i = new Set;
                r.set(t, i)
            } else i = r.get(t), i === void 0 && (i = new Set, r.set(t, i));
            i.has(n) || (i.add(n), e = ql.bind(null, e, t, n), t.then(e, e))
        }

        function Rs(e) {
            do {
                var t;
                if ((t = e.tag === 13) && (t = e.memoizedState, t = t === null || t.dehydrated !== null), t) return e;
                e = e.return
            } while (e !== null);
            return null
        }

        function zs(e, t, n, r, i) {
            return e.mode & 1 ? (e.flags |= 65536, e.lanes = i, e) : (e === t ? e.flags |= 65536 : (e.flags |= 128, n.flags |= 131072, n.flags &= -52805, n.tag === 1 && (n.alternate === null ? n.tag = 17 : (t = oo(-1, 1), t.tag = 2, so(n, t, 1))), n.lanes |= 1), e)
        }
        var Bs = S.ReactCurrentOwner,
            Vs = !1;

        function Hs(e, t, n, r) {
            t.child = e === null ? Wa(t, null, n, r) : Ua(t, e.child, n, r)
        }

        function Us(e, t, n, r, i) {
            n = n.render;
            var a = t.ref;
            return Qa(t, i), r = Ro(e, t, n, r, a, i), n = zo(), e !== null && !Vs ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~i, lc(e, t, i)) : (Da && n && Ca(t), t.flags |= 1, Hs(e, t, r, i), t.child)
        }

        function Ws(e, t, n, r, i) {
            if (e === null) {
                var a = n.type;
                return typeof a == `function` && !tu(a) && a.defaultProps === void 0 && n.compare === null && n.defaultProps === void 0 ? (t.tag = 15, t.type = a, Gs(e, t, a, r, i)) : (e = iu(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e)
            }
            if (a = e.child, (e.lanes & i) === 0) {
                var o = a.memoizedProps;
                if (n = n.compare, n = n === null ? Mr : n, n(o, r) && e.ref === t.ref) return lc(e, t, i)
            }
            return t.flags |= 1, e = ru(a, r), e.ref = t.ref, e.return = t, t.child = e
        }

        function Gs(e, t, n, r, i) {
            if (e !== null) {
                var a = e.memoizedProps;
                if (Mr(a, r) && e.ref === t.ref)
                    if (Vs = !1, t.pendingProps = r = a, (e.lanes & i) !== 0) e.flags & 131072 && (Vs = !0);
                    else return t.lanes = e.lanes, lc(e, t, i)
            }
            return Js(e, t, n, r, i)
        }

        function Ks(e, t, n) {
            var r = t.pendingProps,
                i = r.children,
                a = e === null ? null : e.memoizedState;
            if (r.mode === `hidden`)
                if (!(t.mode & 1)) t.memoizedState = {
                    baseLanes: 0,
                    cachePool: null,
                    transitions: null
                }, V($c, Qc), Qc |= n;
                else {
                    if (!(n & 1073741824)) return e = a === null ? n : a.baseLanes | n, t.lanes = t.childLanes = 1073741824, t.memoizedState = {
                        baseLanes: e,
                        cachePool: null,
                        transitions: null
                    }, t.updateQueue = null, V($c, Qc), Qc |= e, null;
                    t.memoizedState = {
                        baseLanes: 0,
                        cachePool: null,
                        transitions: null
                    }, r = a === null ? n : a.baseLanes, V($c, Qc), Qc |= r
                }
            else a === null ? r = n : (r = a.baseLanes | n, t.memoizedState = null), V($c, Qc), Qc |= r;
            return Hs(e, t, i, n), t.child
        }

        function qs(e, t) {
            var n = t.ref;
            (e === null && n !== null || e !== null && e.ref !== n) && (t.flags |= 512, t.flags |= 2097152)
        }

        function Js(e, t, n, r, i) {
            var a = ea(n) ? Qi : Xi.current;
            return a = $i(t, a), Qa(t, i), n = Ro(e, t, n, r, a, i), r = zo(), e !== null && !Vs ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~i, lc(e, t, i)) : (Da && r && Ca(t), t.flags |= 1, Hs(e, t, n, i), t.child)
        }

        function Ys(e, t, n, r, i) {
            if (ea(n)) {
                var a = !0;
                ia(t)
            } else a = !1;
            if (Qa(t, i), t.stateNode === null) cc(e, t), Os(t, n, r), As(t, n, r, i), r = !0;
            else if (e === null) {
                var o = t.stateNode,
                    s = t.memoizedProps;
                o.props = s;
                var c = o.context,
                    l = n.contextType;
                typeof l == `object` && l ? l = $a(l) : (l = ea(n) ? Qi : Xi.current, l = $i(t, l));
                var u = n.getDerivedStateFromProps,
                    d = typeof u == `function` || typeof o.getSnapshotBeforeUpdate == `function`;
                d || typeof o.UNSAFE_componentWillReceiveProps != `function` && typeof o.componentWillReceiveProps != `function` || (s !== r || c !== l) && ks(t, o, r, l), ro = !1;
                var f = t.memoizedState;
                o.state = f, uo(t, r, o, i), c = t.memoizedState, s !== r || f !== c || Zi.current || ro ? (typeof u == `function` && (Ts(t, n, u, r), c = t.memoizedState), (s = ro || Ds(t, n, s, r, f, c, l)) ? (d || typeof o.UNSAFE_componentWillMount != `function` && typeof o.componentWillMount != `function` || (typeof o.componentWillMount == `function` && o.componentWillMount(), typeof o.UNSAFE_componentWillMount == `function` && o.UNSAFE_componentWillMount()), typeof o.componentDidMount == `function` && (t.flags |= 4194308)) : (typeof o.componentDidMount == `function` && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = c), o.props = r, o.state = c, o.context = l, r = s) : (typeof o.componentDidMount == `function` && (t.flags |= 4194308), r = !1)
            } else {
                o = t.stateNode, ao(e, t), s = t.memoizedProps, l = t.type === t.elementType ? s : ws(t.type, s), o.props = l, d = t.pendingProps, f = o.context, c = n.contextType, typeof c == `object` && c ? c = $a(c) : (c = ea(n) ? Qi : Xi.current, c = $i(t, c));
                var p = n.getDerivedStateFromProps;
                (u = typeof p == `function` || typeof o.getSnapshotBeforeUpdate == `function`) || typeof o.UNSAFE_componentWillReceiveProps != `function` && typeof o.componentWillReceiveProps != `function` || (s !== d || f !== c) && ks(t, o, r, c), ro = !1, f = t.memoizedState, o.state = f, uo(t, r, o, i);
                var m = t.memoizedState;
                s !== d || f !== m || Zi.current || ro ? (typeof p == `function` && (Ts(t, n, p, r), m = t.memoizedState), (l = ro || Ds(t, n, l, r, f, m, c) || !1) ? (u || typeof o.UNSAFE_componentWillUpdate != `function` && typeof o.componentWillUpdate != `function` || (typeof o.componentWillUpdate == `function` && o.componentWillUpdate(r, m, c), typeof o.UNSAFE_componentWillUpdate == `function` && o.UNSAFE_componentWillUpdate(r, m, c)), typeof o.componentDidUpdate == `function` && (t.flags |= 4), typeof o.getSnapshotBeforeUpdate == `function` && (t.flags |= 1024)) : (typeof o.componentDidUpdate != `function` || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != `function` || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = m), o.props = r, o.state = m, o.context = c, r = l) : (typeof o.componentDidUpdate != `function` || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != `function` || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1)
            }
            return Xs(e, t, n, r, a, i)
        }

        function Xs(e, t, n, r, i, a) {
            qs(e, t);
            var o = (t.flags & 128) != 0;
            if (!r && !o) return i && aa(t, n, !1), lc(e, t, a);
            r = t.stateNode, Bs.current = t;
            var s = o && typeof n.getDerivedStateFromError != `function` ? null : r.render();
            return t.flags |= 1, e !== null && o ? (t.child = Ua(t, e.child, null, a), t.child = Ua(t, null, s, a)) : Hs(e, t, s, a), t.memoizedState = r.state, i && aa(t, n, !0), t.child
        }

        function Zs(e) {
            var t = e.stateNode;
            t.pendingContext ? na(e, t.pendingContext, t.pendingContext !== t.context) : t.context && na(e, t.context, !1), vo(e, t.containerInfo)
        }

        function Qs(e, t, n, r, i) {
            return Ia(), La(i), t.flags |= 256, Hs(e, t, n, r), t.child
        }
        var $s = {
            dehydrated: null,
            treeContext: null,
            retryLane: 0
        };

        function ec(e) {
            return {
                baseLanes: e,
                cachePool: null,
                transitions: null
            }
        }

        function tc(e, t, n) {
            var r = t.pendingProps,
                i = So.current,
                a = !1,
                o = (t.flags & 128) != 0,
                s;
            if ((s = o) || (s = e !== null && e.memoizedState === null ? !1 : (i & 2) != 0), s ? (a = !0, t.flags &= -129) : (e === null || e.memoizedState !== null) && (i |= 1), V(So, i & 1), e === null) return Ma(t), e = t.memoizedState, e !== null && (e = e.dehydrated, e !== null) ? (t.mode & 1 ? e.data === `$!` ? t.lanes = 8 : t.lanes = 1073741824 : t.lanes = 1, null) : (o = r.children, e = r.fallback, a ? (r = t.mode, a = t.child, o = {
                mode: `hidden`,
                children: o
            }, !(r & 1) && a !== null ? (a.childLanes = 0, a.pendingProps = o) : a = ou(o, r, 0, null), e = au(e, r, n, null), a.return = t, e.return = t, a.sibling = e, t.child = a, t.child.memoizedState = ec(n), t.memoizedState = $s, e) : nc(t, o));
            if (i = e.memoizedState, i !== null && (s = i.dehydrated, s !== null)) return ic(e, t, o, r, s, i, n);
            if (a) {
                a = r.fallback, o = t.mode, i = e.child, s = i.sibling;
                var c = {
                    mode: `hidden`,
                    children: r.children
                };
                return !(o & 1) && t.child !== i ? (r = t.child, r.childLanes = 0, r.pendingProps = c, t.deletions = null) : (r = ru(i, c), r.subtreeFlags = i.subtreeFlags & 14680064), s === null ? (a = au(a, o, n, null), a.flags |= 2) : a = ru(s, a), a.return = t, r.return = t, r.sibling = a, t.child = r, r = a, a = t.child, o = e.child.memoizedState, o = o === null ? ec(n) : {
                    baseLanes: o.baseLanes | n,
                    cachePool: null,
                    transitions: o.transitions
                }, a.memoizedState = o, a.childLanes = e.childLanes & ~n, t.memoizedState = $s, r
            }
            return a = e.child, e = a.sibling, r = ru(a, {
                mode: `visible`,
                children: r.children
            }), !(t.mode & 1) && (r.lanes = n), r.return = t, r.sibling = null, e !== null && (n = t.deletions, n === null ? (t.deletions = [e], t.flags |= 16) : n.push(e)), t.child = r, t.memoizedState = null, r
        }

        function nc(e, t) {
            return t = ou({
                mode: `visible`,
                children: t
            }, e.mode, 0, null), t.return = e, e.child = t
        }

        function rc(e, t, n, r) {
            return r !== null && La(r), Ua(t, e.child, null, n), e = nc(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e
        }

        function ic(e, t, n, i, a, o, s) {
            if (n) return t.flags & 256 ? (t.flags &= -257, i = Ms(Error(r(422))), rc(e, t, s, i)) : t.memoizedState === null ? (o = i.fallback, a = t.mode, i = ou({
                mode: `visible`,
                children: i.children
            }, a, 0, null), o = au(o, a, s, null), o.flags |= 2, i.return = t, o.return = t, i.sibling = o, t.child = i, t.mode & 1 && Ua(t, e.child, null, s), t.child.memoizedState = ec(s), t.memoizedState = $s, o) : (t.child = e.child, t.flags |= 128, null);
            if (!(t.mode & 1)) return rc(e, t, s, null);
            if (a.data === `$!`) {
                if (i = a.nextSibling && a.nextSibling.dataset, i) var c = i.dgst;
                return i = c, o = Error(r(419)), i = Ms(o, i, void 0), rc(e, t, s, i)
            }
            if (c = (s & e.childLanes) !== 0, Vs || c) {
                if (i = Yc, i !== null) {
                    switch (s & -s) {
                        case 4:
                            a = 2;
                            break;
                        case 16:
                            a = 8;
                            break;
                        case 64:
                        case 128:
                        case 256:
                        case 512:
                        case 1024:
                        case 2048:
                        case 4096:
                        case 8192:
                        case 16384:
                        case 32768:
                        case 65536:
                        case 131072:
                        case 262144:
                        case 524288:
                        case 1048576:
                        case 2097152:
                        case 4194304:
                        case 8388608:
                        case 16777216:
                        case 33554432:
                        case 67108864:
                            a = 32;
                            break;
                        case 536870912:
                            a = 268435456;
                            break;
                        default:
                            a = 0
                    }
                    a = (a & (i.suspendedLanes | s)) === 0 ? a : 0, a !== 0 && a !== o.retryLane && (o.retryLane = a, H(e, a), Sl(i, e, a, -1))
                }
                return Il(), i = Ms(Error(r(421))), rc(e, t, s, i)
            }
            return a.data === `$?` ? (t.flags |= 128, t.child = e.child, t = Yl.bind(null, e), a._reactRetry = t, null) : (e = o.treeContext, Ea = Mi(a.nextSibling), Ta = t, Da = !0, Oa = null, e !== null && (ga[_a++] = ya, ga[_a++] = ba, ga[_a++] = va, ya = e.id, ba = e.overflow, va = t), t = nc(t, i.children), t.flags |= 4096, t)
        }

        function ac(e, t, n) {
            e.lanes |= t;
            var r = e.alternate;
            r !== null && (r.lanes |= t), Za(e.return, t, n)
        }

        function oc(e, t, n, r, i) {
            var a = e.memoizedState;
            a === null ? e.memoizedState = {
                isBackwards: t,
                rendering: null,
                renderingStartTime: 0,
                last: r,
                tail: n,
                tailMode: i
            } : (a.isBackwards = t, a.rendering = null, a.renderingStartTime = 0, a.last = r, a.tail = n, a.tailMode = i)
        }

        function sc(e, t, n) {
            var r = t.pendingProps,
                i = r.revealOrder,
                a = r.tail;
            if (Hs(e, t, r.children, n), r = So.current, r & 2) r = r & 1 | 2, t.flags |= 128;
            else {
                if (e !== null && e.flags & 128) a: for (e = t.child; e !== null;) {
                    if (e.tag === 13) e.memoizedState !== null && ac(e, n, t);
                    else if (e.tag === 19) ac(e, n, t);
                    else if (e.child !== null) {
                        e.child.return = e, e = e.child;
                        continue
                    }
                    if (e === t) break a;
                    for (; e.sibling === null;) {
                        if (e.return === null || e.return === t) break a;
                        e = e.return
                    }
                    e.sibling.return = e.return, e = e.sibling
                }
                r &= 1
            }
            if (V(So, r), !(t.mode & 1)) t.memoizedState = null;
            else switch (i) {
                case `forwards`:
                    for (n = t.child, i = null; n !== null;) e = n.alternate, e !== null && Co(e) === null && (i = n), n = n.sibling;
                    n = i, n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), oc(t, !1, i, n, a);
                    break;
                case `backwards`:
                    for (n = null, i = t.child, t.child = null; i !== null;) {
                        if (e = i.alternate, e !== null && Co(e) === null) {
                            t.child = i;
                            break
                        }
                        e = i.sibling, i.sibling = n, n = i, i = e
                    }
                    oc(t, !0, n, null, a);
                    break;
                case `together`:
                    oc(t, !1, null, null, void 0);
                    break;
                default:
                    t.memoizedState = null
            }
            return t.child
        }

        function cc(e, t) {
            !(t.mode & 1) && e !== null && (e.alternate = null, t.alternate = null, t.flags |= 2)
        }

        function lc(e, t, n) {
            if (e !== null && (t.dependencies = e.dependencies), nl |= t.lanes, (n & t.childLanes) === 0) return null;
            if (e !== null && t.child !== e.child) throw Error(r(153));
            if (t.child !== null) {
                for (e = t.child, n = ru(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = ru(e, e.pendingProps), n.return = t;
                n.sibling = null
            }
            return t.child
        }

        function uc(e, t, n) {
            switch (t.tag) {
                case 3:
                    Zs(t), Ia();
                    break;
                case 5:
                    bo(t);
                    break;
                case 1:
                    ea(t.type) && ia(t);
                    break;
                case 4:
                    vo(t, t.stateNode.containerInfo);
                    break;
                case 10:
                    var r = t.type._context,
                        i = t.memoizedProps.value;
                    V(Ga, r._currentValue), r._currentValue = i;
                    break;
                case 13:
                    if (r = t.memoizedState, r !== null) return r.dehydrated === null ? (n & t.child.childLanes) === 0 ? (V(So, So.current & 1), e = lc(e, t, n), e === null ? null : e.sibling) : tc(e, t, n) : (V(So, So.current & 1), t.flags |= 128, null);
                    V(So, So.current & 1);
                    break;
                case 19:
                    if (r = (n & t.childLanes) !== 0, e.flags & 128) {
                        if (r) return sc(e, t, n);
                        t.flags |= 128
                    }
                    if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), V(So, So.current), r) break;
                    return null;
                case 22:
                case 23:
                    return t.lanes = 0, Ks(e, t, n)
            }
            return lc(e, t, n)
        }
        var dc = function(e, t) {
                for (var n = t.child; n !== null;) {
                    if (n.tag === 5 || n.tag === 6) e.appendChild(n.stateNode);
                    else if (n.tag !== 4 && n.child !== null) {
                        n.child.return = n, n = n.child;
                        continue
                    }
                    if (n === t) break;
                    for (; n.sibling === null;) {
                        if (n.return === null || n.return === t) return;
                        n = n.return
                    }
                    n.sibling.return = n.return, n = n.sibling
                }
            },
            U = function(e, t, n, r) {
                var i = e.memoizedProps;
                if (i !== r) {
                    e = t.stateNode, _o(mo.current);
                    var o = null;
                    switch (n) {
                        case `input`:
                            i = he(e, i), r = he(e, r), o = [];
                            break;
                        case `select`:
                            i = P({}, i, {
                                value: void 0
                            }), r = P({}, r, {
                                value: void 0
                            }), o = [];
                            break;
                        case `textarea`:
                            i = Ce(e, i), r = Ce(e, r), o = [];
                            break;
                        default:
                            typeof i.onClick != `function` && typeof r.onClick == `function` && (e.onclick = Si)
                    }
                    Re(n, r);
                    var s;
                    for (u in n = null, i)
                        if (!r.hasOwnProperty(u) && i.hasOwnProperty(u) && i[u] != null)
                            if (u === `style`) {
                                var c = i[u];
                                for (s in c) c.hasOwnProperty(s) && (n || = {}, n[s] = ``)
                            } else u !== `dangerouslySetInnerHTML` && u !== `children` && u !== `suppressContentEditableWarning` && u !== `suppressHydrationWarning` && u !== `autoFocus` && (a.hasOwnProperty(u) ? o || = [] : (o || = []).push(u, null));
                    for (u in r) {
                        var l = r[u];
                        if (c = i ? .[u], r.hasOwnProperty(u) && l !== c && (l != null || c != null))
                            if (u === `style`)
                                if (c) {
                                    for (s in c) !c.hasOwnProperty(s) || l && l.hasOwnProperty(s) || (n || = {}, n[s] = ``);
                                    for (s in l) l.hasOwnProperty(s) && c[s] !== l[s] && (n || = {}, n[s] = l[s])
                                } else n || (o || = [], o.push(u, n)), n = l;
                        else u === `dangerouslySetInnerHTML` ? (l = l ? l.__html : void 0, c = c ? c.__html : void 0, l != null && c !== l && (o || = []).push(u, l)) : u === `children` ? typeof l != `string` && typeof l != `number` || (o || = []).push(u, `` + l) : u !== `suppressContentEditableWarning` && u !== `suppressHydrationWarning` && (a.hasOwnProperty(u) ? (l != null && u === `onScroll` && B(`scroll`, e), o || c === l || (o = [])) : (o || = []).push(u, l))
                    }
                    n && (o || = []).push(`style`, n);
                    var u = o;
                    (t.updateQueue = u) && (t.flags |= 4)
                }
            },
            fc = function(e, t, n, r) {
                n !== r && (t.flags |= 4)
            };

        function pc(e, t) {
            if (!Da) switch (e.tailMode) {
                case `hidden`:
                    t = e.tail;
                    for (var n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
                    n === null ? e.tail = null : n.sibling = null;
                    break;
                case `collapsed`:
                    n = e.tail;
                    for (var r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
                    r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null
            }
        }

        function mc(e) {
            var t = e.alternate !== null && e.alternate.child === e.child,
                n = 0,
                r = 0;
            if (t)
                for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 14680064, r |= i.flags & 14680064, i.return = e, i = i.sibling;
            else
                for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
            return e.subtreeFlags |= r, e.childLanes = n, t
        }

        function hc(e, t, n) {
            var i = t.pendingProps;
            switch (wa(t), t.tag) {
                case 2:
                case 16:
                case 15:
                case 0:
                case 11:
                case 7:
                case 8:
                case 12:
                case 9:
                case 14:
                    return mc(t), null;
                case 1:
                    return ea(t.type) && ta(), mc(t), null;
                case 3:
                    return i = t.stateNode, yo(), Ji(Zi), Ji(Xi), To(), i.pendingContext && (i.context = i.pendingContext, i.pendingContext = null), (e === null || e.child === null) && (Pa(t) ? t.flags |= 4 : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, Oa !== null && (El(Oa), Oa = null))), mc(t), null;
                case 5:
                    xo(t);
                    var o = _o(go.current);
                    if (n = t.type, e !== null && t.stateNode != null) U(e, t, n, i, o), e.ref !== t.ref && (t.flags |= 512, t.flags |= 2097152);
                    else {
                        if (!i) {
                            if (t.stateNode === null) throw Error(r(166));
                            return mc(t), null
                        }
                        if (e = _o(mo.current), Pa(t)) {
                            i = t.stateNode, n = t.type;
                            var s = t.memoizedProps;
                            switch (i[Fi] = t, i[Ii] = s, e = (t.mode & 1) != 0, n) {
                                case `dialog`:
                                    B(`cancel`, i), B(`close`, i);
                                    break;
                                case `iframe`:
                                case `object`:
                                case `embed`:
                                    B(`load`, i);
                                    break;
                                case `video`:
                                case `audio`:
                                    for (o = 0; o < ai.length; o++) B(ai[o], i);
                                    break;
                                case `source`:
                                    B(`error`, i);
                                    break;
                                case `img`:
                                case `image`:
                                case `link`:
                                    B(`error`, i), B(`load`, i);
                                    break;
                                case `details`:
                                    B(`toggle`, i);
                                    break;
                                case `input`:
                                    ge(i, s), B(`invalid`, i);
                                    break;
                                case `select`:
                                    i._wrapperState = {
                                        wasMultiple: !!s.multiple
                                    }, B(`invalid`, i);
                                    break;
                                case `textarea`:
                                    we(i, s), B(`invalid`, i)
                            }
                            for (var c in Re(n, s), o = null, s)
                                if (s.hasOwnProperty(c)) {
                                    var l = s[c];
                                    c === `children` ? typeof l == `string` ? i.textContent !== l && (!0 !== s.suppressHydrationWarning && xi(i.textContent, l, e), o = [`children`, l]) : typeof l == `number` && i.textContent !== `` + l && (!0 !== s.suppressHydrationWarning && xi(i.textContent, l, e), o = [`children`, `` + l]) : a.hasOwnProperty(c) && l != null && c === `onScroll` && B(`scroll`, i)
                                }
                            switch (n) {
                                case `input`:
                                    fe(i), ye(i, s, !0);
                                    break;
                                case `textarea`:
                                    fe(i), Ee(i);
                                    break;
                                case `select`:
                                case `option`:
                                    break;
                                default:
                                    typeof s.onClick == `function` && (i.onclick = Si)
                            }
                            i = o, t.updateQueue = i, i !== null && (t.flags |= 4)
                        } else {
                            c = o.nodeType === 9 ? o : o.ownerDocument, e === `http://www.w3.org/1999/xhtml` && (e = De(n)), e === `http://www.w3.org/1999/xhtml` ? n === `script` ? (e = c.createElement(`div`), e.innerHTML = `<script><\/script>`, e = e.removeChild(e.firstChild)) : typeof i.is == `string` ? e = c.createElement(n, {
                                is: i.is
                            }) : (e = c.createElement(n), n === `select` && (c = e, i.multiple ? c.multiple = !0 : i.size && (c.size = i.size))) : e = c.createElementNS(e, n), e[Fi] = t, e[Ii] = i, dc(e, t, !1, !1), t.stateNode = e;
                            a: {
                                switch (c = L(n, i), n) {
                                    case `dialog`:
                                        B(`cancel`, e), B(`close`, e), o = i;
                                        break;
                                    case `iframe`:
                                    case `object`:
                                    case `embed`:
                                        B(`load`, e), o = i;
                                        break;
                                    case `video`:
                                    case `audio`:
                                        for (o = 0; o < ai.length; o++) B(ai[o], e);
                                        o = i;
                                        break;
                                    case `source`:
                                        B(`error`, e), o = i;
                                        break;
                                    case `img`:
                                    case `image`:
                                    case `link`:
                                        B(`error`, e), B(`load`, e), o = i;
                                        break;
                                    case `details`:
                                        B(`toggle`, e), o = i;
                                        break;
                                    case `input`:
                                        ge(e, i), o = he(e, i), B(`invalid`, e);
                                        break;
                                    case `option`:
                                        o = i;
                                        break;
                                    case `select`:
                                        e._wrapperState = {
                                            wasMultiple: !!i.multiple
                                        }, o = P({}, i, {
                                            value: void 0
                                        }), B(`invalid`, e);
                                        break;
                                    case `textarea`:
                                        we(e, i), o = Ce(e, i), B(`invalid`, e);
                                        break;
                                    default:
                                        o = i
                                }
                                for (s in Re(n, o), l = o, l)
                                    if (l.hasOwnProperty(s)) {
                                        var u = l[s];
                                        s === `style` ? Ie(e, u) : s === `dangerouslySetInnerHTML` ? (u = u ? u.__html : void 0, u != null && Ae(e, u)) : s === `children` ? typeof u == `string` ? (n !== `textarea` || u !== ``) && Me(e, u) : typeof u == `number` && Me(e, `` + u) : s !== `suppressContentEditableWarning` && s !== `suppressHydrationWarning` && s !== `autoFocus` && (a.hasOwnProperty(s) ? u != null && s === `onScroll` && B(`scroll`, e) : u != null && x(e, s, u, c))
                                    }
                                switch (n) {
                                    case `input`:
                                        fe(e), ye(e, i, !1);
                                        break;
                                    case `textarea`:
                                        fe(e), Ee(e);
                                        break;
                                    case `option`:
                                        i.value != null && e.setAttribute(`value`, `` + le(i.value));
                                        break;
                                    case `select`:
                                        e.multiple = !!i.multiple, s = i.value, s == null ? i.defaultValue != null && Se(e, !!i.multiple, i.defaultValue, !0) : Se(e, !!i.multiple, s, !1);
                                        break;
                                    default:
                                        typeof o.onClick == `function` && (e.onclick = Si)
                                }
                                switch (n) {
                                    case `button`:
                                    case `input`:
                                    case `select`:
                                    case `textarea`:
                                        i = !!i.autoFocus;
                                        break a;
                                    case `img`:
                                        i = !0;
                                        break a;
                                    default:
                                        i = !1
                                }
                            }
                            i && (t.flags |= 4)
                        }
                        t.ref !== null && (t.flags |= 512, t.flags |= 2097152)
                    }
                    return mc(t), null;
                case 6:
                    if (e && t.stateNode != null) fc(e, t, e.memoizedProps, i);
                    else {
                        if (typeof i != `string` && t.stateNode === null) throw Error(r(166));
                        if (n = _o(go.current), _o(mo.current), Pa(t)) {
                            if (i = t.stateNode, n = t.memoizedProps, i[Fi] = t, (s = i.nodeValue !== n) && (e = Ta, e !== null)) switch (e.tag) {
                                case 3:
                                    xi(i.nodeValue, n, (e.mode & 1) != 0);
                                    break;
                                case 5:
                                    !0 !== e.memoizedProps.suppressHydrationWarning && xi(i.nodeValue, n, (e.mode & 1) != 0)
                            }
                            s && (t.flags |= 4)
                        } else i = (n.nodeType === 9 ? n : n.ownerDocument).createTextNode(i), i[Fi] = t, t.stateNode = i
                    }
                    return mc(t), null;
                case 13:
                    if (Ji(So), i = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
                        if (Da && Ea !== null && t.mode & 1 && !(t.flags & 128)) Fa(), Ia(), t.flags |= 98560, s = !1;
                        else if (s = Pa(t), i !== null && i.dehydrated !== null) {
                            if (e === null) {
                                if (!s) throw Error(r(318));
                                if (s = t.memoizedState, s = s === null ? null : s.dehydrated, !s) throw Error(r(317));
                                s[Fi] = t
                            } else Ia(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
                            mc(t), s = !1
                        } else Oa !== null && (El(Oa), Oa = null), s = !0;
                        if (!s) return t.flags & 65536 ? t : null
                    }
                    return t.flags & 128 ? (t.lanes = n, t) : (i = i !== null, i !== (e !== null && e.memoizedState !== null) && i && (t.child.flags |= 8192, t.mode & 1 && (e === null || So.current & 1 ? el === 0 && (el = 3) : Il())), t.updateQueue !== null && (t.flags |= 4), mc(t), null);
                case 4:
                    return yo(), e === null && di(t.stateNode.containerInfo), mc(t), null;
                case 10:
                    return Xa(t.type._context), mc(t), null;
                case 17:
                    return ea(t.type) && ta(), mc(t), null;
                case 19:
                    if (Ji(So), s = t.memoizedState, s === null) return mc(t), null;
                    if (i = (t.flags & 128) != 0, c = s.rendering, c === null)
                        if (i) pc(s, !1);
                        else {
                            if (el !== 0 || e !== null && e.flags & 128)
                                for (e = t.child; e !== null;) {
                                    if (c = Co(e), c !== null) {
                                        for (t.flags |= 128, pc(s, !1), i = c.updateQueue, i !== null && (t.updateQueue = i, t.flags |= 4), t.subtreeFlags = 0, i = n, n = t.child; n !== null;) s = n, e = i, s.flags &= 14680066, c = s.alternate, c === null ? (s.childLanes = 0, s.lanes = e, s.child = null, s.subtreeFlags = 0, s.memoizedProps = null, s.memoizedState = null, s.updateQueue = null, s.dependencies = null, s.stateNode = null) : (s.childLanes = c.childLanes, s.lanes = c.lanes, s.child = c.child, s.subtreeFlags = 0, s.deletions = null, s.memoizedProps = c.memoizedProps, s.memoizedState = c.memoizedState, s.updateQueue = c.updateQueue, s.type = c.type, e = c.dependencies, s.dependencies = e === null ? null : {
                                            lanes: e.lanes,
                                            firstContext: e.firstContext
                                        }), n = n.sibling;
                                        return V(So, So.current & 1 | 2), t.child
                                    }
                                    e = e.sibling
                                }
                            s.tail !== null && _t() > cl && (t.flags |= 128, i = !0, pc(s, !1), t.lanes = 4194304)
                        }
                    else {
                        if (!i)
                            if (e = Co(c), e !== null) {
                                if (t.flags |= 128, i = !0, n = e.updateQueue, n !== null && (t.updateQueue = n, t.flags |= 4), pc(s, !0), s.tail === null && s.tailMode === `hidden` && !c.alternate && !Da) return mc(t), null
                            } else 2 * _t() - s.renderingStartTime > cl && n !== 1073741824 && (t.flags |= 128, i = !0, pc(s, !1), t.lanes = 4194304);
                        s.isBackwards ? (c.sibling = t.child, t.child = c) : (n = s.last, n === null ? t.child = c : n.sibling = c, s.last = c)
                    }
                    return s.tail === null ? (mc(t), null) : (t = s.tail, s.rendering = t, s.tail = t.sibling, s.renderingStartTime = _t(), t.sibling = null, n = So.current, V(So, i ? n & 1 | 2 : n & 1), t);
                case 22:
                case 23:
                    return Ml(), i = t.memoizedState !== null, e !== null && e.memoizedState !== null !== i && (t.flags |= 8192), i && t.mode & 1 ? Qc & 1073741824 && (mc(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : mc(t), null;
                case 24:
                    return null;
                case 25:
                    return null
            }
            throw Error(r(156, t.tag))
        }

        function gc(e, t) {
            switch (wa(t), t.tag) {
                case 1:
                    return ea(t.type) && ta(), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
                case 3:
                    return yo(), Ji(Zi), Ji(Xi), To(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
                case 5:
                    return xo(t), null;
                case 13:
                    if (Ji(So), e = t.memoizedState, e !== null && e.dehydrated !== null) {
                        if (t.alternate === null) throw Error(r(340));
                        Ia()
                    }
                    return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
                case 19:
                    return Ji(So), null;
                case 4:
                    return yo(), null;
                case 10:
                    return Xa(t.type._context), null;
                case 22:
                case 23:
                    return Ml(), null;
                case 24:
                    return null;
                default:
                    return null
            }
        }
        var _c = !1,
            vc = !1,
            yc = typeof WeakSet == `function` ? WeakSet : Set,
            W = null;

        function bc(e, t) {
            var n = e.ref;
            if (n !== null)
                if (typeof n == `function`) try {
                    n(null)
                } catch (n) {
                    Kl(e, t, n)
                } else n.current = null
        }

        function xc(e, t, n) {
            try {
                n()
            } catch (n) {
                Kl(e, t, n)
            }
        }
        var Sc = !1;

        function Cc(e, t) {
            if (Ci = hn, e = Ir(), Lr(e)) {
                if (`selectionStart` in e) var n = {
                    start: e.selectionStart,
                    end: e.selectionEnd
                };
                else a: {
                    n = (n = e.ownerDocument) && n.defaultView || window;
                    var i = n.getSelection && n.getSelection();
                    if (i && i.rangeCount !== 0) {
                        n = i.anchorNode;
                        var a = i.anchorOffset,
                            o = i.focusNode;
                        i = i.focusOffset;
                        try {
                            n.nodeType, o.nodeType
                        } catch {
                            n = null;
                            break a
                        }
                        var s = 0,
                            c = -1,
                            l = -1,
                            u = 0,
                            d = 0,
                            f = e,
                            p = null;
                        b: for (;;) {
                            for (var m; f !== n || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || i !== 0 && f.nodeType !== 3 || (l = s + i), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
                            for (;;) {
                                if (f === e) break b;
                                if (p === n && ++u === a && (c = s), p === o && ++d === i && (l = s), (m = f.nextSibling) !== null) break;
                                f = p, p = f.parentNode
                            }
                            f = m
                        }
                        n = c === -1 || l === -1 ? null : {
                            start: c,
                            end: l
                        }
                    } else n = null
                }
                n || = {
                    start: 0,
                    end: 0
                }
            } else n = null;
            for (wi = {
                    focusedElem: e,
                    selectionRange: n
                }, hn = !1, W = t; W !== null;)
                if (t = W, e = t.child, t.subtreeFlags & 1028 && e !== null) e.return = t, W = e;
                else
                    for (; W !== null;) {
                        t = W;
                        try {
                            var h = t.alternate;
                            if (t.flags & 1024) switch (t.tag) {
                                case 0:
                                case 11:
                                case 15:
                                    break;
                                case 1:
                                    if (h !== null) {
                                        var g = h.memoizedProps,
                                            _ = h.memoizedState,
                                            v = t.stateNode;
                                        v.__reactInternalSnapshotBeforeUpdate = v.getSnapshotBeforeUpdate(t.elementType === t.type ? g : ws(t.type, g), _)
                                    }
                                    break;
                                case 3:
                                    var y = t.stateNode.containerInfo;
                                    y.nodeType === 1 ? y.textContent = `` : y.nodeType === 9 && y.documentElement && y.removeChild(y.documentElement);
                                    break;
                                case 5:
                                case 6:
                                case 4:
                                case 17:
                                    break;
                                default:
                                    throw Error(r(163))
                            }
                        } catch (e) {
                            Kl(t, t.return, e)
                        }
                        if (e = t.sibling, e !== null) {
                            e.return = t.return, W = e;
                            break
                        }
                        W = t.return
                    }
            return h = Sc, Sc = !1, h
        }

        function wc(e, t, n) {
            var r = t.updateQueue;
            if (r = r === null ? null : r.lastEffect, r !== null) {
                var i = r = r.next;
                do {
                    if ((i.tag & e) === e) {
                        var a = i.destroy;
                        i.destroy = void 0, a !== void 0 && xc(t, n, a)
                    }
                    i = i.next
                } while (i !== r)
            }
        }

        function Tc(e, t) {
            if (t = t.updateQueue, t = t === null ? null : t.lastEffect, t !== null) {
                var n = t = t.next;
                do {
                    if ((n.tag & e) === e) {
                        var r = n.create;
                        n.destroy = r()
                    }
                    n = n.next
                } while (n !== t)
            }
        }

        function Ec(e) {
            var t = e.ref;
            if (t !== null) {
                var n = e.stateNode;
                switch (e.tag) {
                    case 5:
                        e = n;
                        break;
                    default:
                        e = n
                }
                typeof t == `function` ? t(e) : t.current = e
            }
        }

        function Dc(e) {
            var t = e.alternate;
            t !== null && (e.alternate = null, Dc(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && (delete t[Fi], delete t[Ii], delete t[Ri], delete t[zi], delete t[Bi])), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null
        }

        function Oc(e) {
            return e.tag === 5 || e.tag === 3 || e.tag === 4
        }

        function kc(e) {
            a: for (;;) {
                for (; e.sibling === null;) {
                    if (e.return === null || Oc(e.return)) return null;
                    e = e.return
                }
                for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
                    if (e.flags & 2 || e.child === null || e.tag === 4) continue a;
                    e.child.return = e, e = e.child
                }
                if (!(e.flags & 2)) return e.stateNode
            }
        }

        function Ac(e, t, n) {
            var r = e.tag;
            if (r === 5 || r === 6) e = e.stateNode, t ? n.nodeType === 8 ? n.parentNode.insertBefore(e, t) : n.insertBefore(e, t) : (n.nodeType === 8 ? (t = n.parentNode, t.insertBefore(e, n)) : (t = n, t.appendChild(e)), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = Si));
            else if (r !== 4 && (e = e.child, e !== null))
                for (Ac(e, t, n), e = e.sibling; e !== null;) Ac(e, t, n), e = e.sibling
        }

        function jc(e, t, n) {
            var r = e.tag;
            if (r === 5 || r === 6) e = e.stateNode, t ? n.insertBefore(e, t) : n.appendChild(e);
            else if (r !== 4 && (e = e.child, e !== null))
                for (jc(e, t, n), e = e.sibling; e !== null;) jc(e, t, n), e = e.sibling
        }
        var Mc = null,
            Nc = !1;

        function Pc(e, t, n) {
            for (n = n.child; n !== null;) Fc(e, t, n), n = n.sibling
        }

        function Fc(e, t, n) {
            if (Tt && typeof Tt.onCommitFiberUnmount == `function`) try {
                Tt.onCommitFiberUnmount(wt, n)
            } catch {}
            switch (n.tag) {
                case 5:
                    vc || bc(n, t);
                case 6:
                    var r = Mc,
                        i = Nc;
                    Mc = null, Pc(e, t, n), Mc = r, Nc = i, Mc !== null && (Nc ? (e = Mc, n = n.stateNode, e.nodeType === 8 ? e.parentNode.removeChild(n) : e.removeChild(n)) : Mc.removeChild(n.stateNode));
                    break;
                case 18:
                    Mc !== null && (Nc ? (e = Mc, n = n.stateNode, e.nodeType === 8 ? ji(e.parentNode, n) : e.nodeType === 1 && ji(e, n), pn(e)) : ji(Mc, n.stateNode));
                    break;
                case 4:
                    r = Mc, i = Nc, Mc = n.stateNode.containerInfo, Nc = !0, Pc(e, t, n), Mc = r, Nc = i;
                    break;
                case 0:
                case 11:
                case 14:
                case 15:
                    if (!vc && (r = n.updateQueue, r !== null && (r = r.lastEffect, r !== null))) {
                        i = r = r.next;
                        do {
                            var a = i,
                                o = a.destroy;
                            a = a.tag, o !== void 0 && (a & 2 || a & 4) && xc(n, t, o), i = i.next
                        } while (i !== r)
                    }
                    Pc(e, t, n);
                    break;
                case 1:
                    if (!vc && (bc(n, t), r = n.stateNode, typeof r.componentWillUnmount == `function`)) try {
                        r.props = n.memoizedProps, r.state = n.memoizedState, r.componentWillUnmount()
                    } catch (e) {
                        Kl(n, t, e)
                    }
                    Pc(e, t, n);
                    break;
                case 21:
                    Pc(e, t, n);
                    break;
                case 22:
                    n.mode & 1 ? (vc = (r = vc) || n.memoizedState !== null, Pc(e, t, n), vc = r) : Pc(e, t, n);
                    break;
                default:
                    Pc(e, t, n)
            }
        }

        function Ic(e) {
            var t = e.updateQueue;
            if (t !== null) {
                e.updateQueue = null;
                var n = e.stateNode;
                n === null && (n = e.stateNode = new yc), t.forEach(function(t) {
                    var r = Xl.bind(null, e, t);
                    n.has(t) || (n.add(t), t.then(r, r))
                })
            }
        }

        function Lc(e, t) {
            var n = t.deletions;
            if (n !== null)
                for (var i = 0; i < n.length; i++) {
                    var a = n[i];
                    try {
                        var o = e,
                            s = t,
                            c = s;
                        a: for (; c !== null;) {
                            switch (c.tag) {
                                case 5:
                                    Mc = c.stateNode, Nc = !1;
                                    break a;
                                case 3:
                                    Mc = c.stateNode.containerInfo, Nc = !0;
                                    break a;
                                case 4:
                                    Mc = c.stateNode.containerInfo, Nc = !0;
                                    break a
                            }
                            c = c.return
                        }
                        if (Mc === null) throw Error(r(160));
                        Fc(o, s, a), Mc = null, Nc = !1;
                        var l = a.alternate;
                        l !== null && (l.return = null), a.return = null
                    } catch (e) {
                        Kl(a, t, e)
                    }
                }
            if (t.subtreeFlags & 12854)
                for (t = t.child; t !== null;) Rc(t, e), t = t.sibling
        }

        function Rc(e, t) {
            var n = e.alternate,
                i = e.flags;
            switch (e.tag) {
                case 0:
                case 11:
                case 14:
                case 15:
                    if (Lc(t, e), zc(e), i & 4) {
                        try {
                            wc(3, e, e.return), Tc(3, e)
                        } catch (t) {
                            Kl(e, e.return, t)
                        }
                        try {
                            wc(5, e, e.return)
                        } catch (t) {
                            Kl(e, e.return, t)
                        }
                    }
                    break;
                case 1:
                    Lc(t, e), zc(e), i & 512 && n !== null && bc(n, n.return);
                    break;
                case 5:
                    if (Lc(t, e), zc(e), i & 512 && n !== null && bc(n, n.return), e.flags & 32) {
                        var a = e.stateNode;
                        try {
                            Me(a, ``)
                        } catch (t) {
                            Kl(e, e.return, t)
                        }
                    }
                    if (i & 4 && (a = e.stateNode, a != null)) {
                        var o = e.memoizedProps,
                            s = n === null ? o : n.memoizedProps,
                            c = e.type,
                            l = e.updateQueue;
                        if (e.updateQueue = null, l !== null) try {
                            c === `input` && o.type === `radio` && o.name != null && _e(a, o), L(c, s);
                            var u = L(c, o);
                            for (s = 0; s < l.length; s += 2) {
                                var d = l[s],
                                    f = l[s + 1];
                                d === `style` ? Ie(a, f) : d === `dangerouslySetInnerHTML` ? Ae(a, f) : d === `children` ? Me(a, f) : x(a, d, f, u)
                            }
                            switch (c) {
                                case `input`:
                                    ve(a, o);
                                    break;
                                case `textarea`:
                                    Te(a, o);
                                    break;
                                case `select`:
                                    var p = a._wrapperState.wasMultiple;
                                    a._wrapperState.wasMultiple = !!o.multiple;
                                    var m = o.value;
                                    m == null ? p !== !!o.multiple && (o.defaultValue == null ? Se(a, !!o.multiple, o.multiple ? [] : ``, !1) : Se(a, !!o.multiple, o.defaultValue, !0)) : Se(a, !!o.multiple, m, !1)
                            }
                            a[Ii] = o
                        } catch (t) {
                            Kl(e, e.return, t)
                        }
                    }
                    break;
                case 6:
                    if (Lc(t, e), zc(e), i & 4) {
                        if (e.stateNode === null) throw Error(r(162));
                        a = e.stateNode, o = e.memoizedProps;
                        try {
                            a.nodeValue = o
                        } catch (t) {
                            Kl(e, e.return, t)
                        }
                    }
                    break;
                case 3:
                    if (Lc(t, e), zc(e), i & 4 && n !== null && n.memoizedState.isDehydrated) try {
                        pn(t.containerInfo)
                    } catch (t) {
                        Kl(e, e.return, t)
                    }
                    break;
                case 4:
                    Lc(t, e), zc(e);
                    break;
                case 13:
                    Lc(t, e), zc(e), a = e.child, a.flags & 8192 && (o = a.memoizedState !== null, a.stateNode.isHidden = o, !o || a.alternate !== null && a.alternate.memoizedState !== null || (sl = _t())), i & 4 && Ic(e);
                    break;
                case 22:
                    if (d = n !== null && n.memoizedState !== null, e.mode & 1 ? (vc = (u = vc) || d, Lc(t, e), vc = u) : Lc(t, e), zc(e), i & 8192) {
                        if (u = e.memoizedState !== null, (e.stateNode.isHidden = u) && !d && e.mode & 1)
                            for (W = e, d = e.child; d !== null;) {
                                for (f = W = d; W !== null;) {
                                    switch (p = W, m = p.child, p.tag) {
                                        case 0:
                                        case 11:
                                        case 14:
                                        case 15:
                                            wc(4, p, p.return);
                                            break;
                                        case 1:
                                            bc(p, p.return);
                                            var h = p.stateNode;
                                            if (typeof h.componentWillUnmount == `function`) {
                                                i = p, n = p.return;
                                                try {
                                                    t = i, h.props = t.memoizedProps, h.state = t.memoizedState, h.componentWillUnmount()
                                                } catch (e) {
                                                    Kl(i, n, e)
                                                }
                                            }
                                            break;
                                        case 5:
                                            bc(p, p.return);
                                            break;
                                        case 22:
                                            if (p.memoizedState !== null) {
                                                Uc(f);
                                                continue
                                            }
                                    }
                                    m === null ? Uc(f) : (m.return = p, W = m)
                                }
                                d = d.sibling
                            }
                        a: for (d = null, f = e;;) {
                            if (f.tag === 5) {
                                if (d === null) {
                                    d = f;
                                    try {
                                        a = f.stateNode, u ? (o = a.style, typeof o.setProperty == `function` ? o.setProperty(`display`, `none`, `important`) : o.display = `none`) : (c = f.stateNode, l = f.memoizedProps.style, s = l != null && l.hasOwnProperty(`display`) ? l.display : null, c.style.display = Fe(`display`, s))
                                    } catch (t) {
                                        Kl(e, e.return, t)
                                    }
                                }
                            } else if (f.tag === 6) {
                                if (d === null) try {
                                    f.stateNode.nodeValue = u ? `` : f.memoizedProps
                                } catch (t) {
                                    Kl(e, e.return, t)
                                }
                            } else if ((f.tag !== 22 && f.tag !== 23 || f.memoizedState === null || f === e) && f.child !== null) {
                                f.child.return = f, f = f.child;
                                continue
                            }
                            if (f === e) break a;
                            for (; f.sibling === null;) {
                                if (f.return === null || f.return === e) break a;
                                d === f && (d = null), f = f.return
                            }
                            d === f && (d = null), f.sibling.return = f.return, f = f.sibling
                        }
                    }
                    break;
                case 19:
                    Lc(t, e), zc(e), i & 4 && Ic(e);
                    break;
                case 21:
                    break;
                default:
                    Lc(t, e), zc(e)
            }
        }

        function zc(e) {
            var t = e.flags;
            if (t & 2) {
                try {
                    a: {
                        for (var n = e.return; n !== null;) {
                            if (Oc(n)) {
                                var i = n;
                                break a
                            }
                            n = n.return
                        }
                        throw Error(r(160))
                    }
                    switch (i.tag) {
                        case 5:
                            var a = i.stateNode;
                            i.flags & 32 && (Me(a, ``), i.flags &= -33), jc(e, kc(e), a);
                            break;
                        case 3:
                        case 4:
                            var o = i.stateNode.containerInfo;
                            Ac(e, kc(e), o);
                            break;
                        default:
                            throw Error(r(161))
                    }
                }
                catch (t) {
                    Kl(e, e.return, t)
                }
                e.flags &= -3
            }
            t & 4096 && (e.flags &= -4097)
        }

        function Bc(e, t, n) {
            W = e, Vc(e, t, n)
        }

        function Vc(e, t, n) {
            for (var r = (e.mode & 1) != 0; W !== null;) {
                var i = W,
                    a = i.child;
                if (i.tag === 22 && r) {
                    var o = i.memoizedState !== null || _c;
                    if (!o) {
                        var s = i.alternate,
                            c = s !== null && s.memoizedState !== null || vc;
                        s = _c;
                        var l = vc;
                        if (_c = o, (vc = c) && !l)
                            for (W = i; W !== null;) o = W, c = o.child, o.tag === 22 && o.memoizedState !== null || c === null ? Wc(i) : (c.return = o, W = c);
                        for (; a !== null;) W = a, Vc(a, t, n), a = a.sibling;
                        W = i, _c = s, vc = l
                    }
                    Hc(e, t, n)
                } else i.subtreeFlags & 8772 && a !== null ? (a.return = i, W = a) : Hc(e, t, n)
            }
        }

        function Hc(e) {
            for (; W !== null;) {
                var t = W;
                if (t.flags & 8772) {
                    var n = t.alternate;
                    try {
                        if (t.flags & 8772) switch (t.tag) {
                            case 0:
                            case 11:
                            case 15:
                                vc || Tc(5, t);
                                break;
                            case 1:
                                var i = t.stateNode;
                                if (t.flags & 4 && !vc)
                                    if (n === null) i.componentDidMount();
                                    else {
                                        var a = t.elementType === t.type ? n.memoizedProps : ws(t.type, n.memoizedProps);
                                        i.componentDidUpdate(a, n.memoizedState, i.__reactInternalSnapshotBeforeUpdate)
                                    }
                                var o = t.updateQueue;
                                o !== null && fo(t, o, i);
                                break;
                            case 3:
                                var s = t.updateQueue;
                                if (s !== null) {
                                    if (n = null, t.child !== null) switch (t.child.tag) {
                                        case 5:
                                            n = t.child.stateNode;
                                            break;
                                        case 1:
                                            n = t.child.stateNode
                                    }
                                    fo(t, s, n)
                                }
                                break;
                            case 5:
                                var c = t.stateNode;
                                if (n === null && t.flags & 4) {
                                    n = c;
                                    var l = t.memoizedProps;
                                    switch (t.type) {
                                        case `button`:
                                        case `input`:
                                        case `select`:
                                        case `textarea`:
                                            l.autoFocus && n.focus();
                                            break;
                                        case `img`:
                                            l.src && (n.src = l.src)
                                    }
                                }
                                break;
                            case 6:
                                break;
                            case 4:
                                break;
                            case 12:
                                break;
                            case 13:
                                if (t.memoizedState === null) {
                                    var u = t.alternate;
                                    if (u !== null) {
                                        var d = u.memoizedState;
                                        if (d !== null) {
                                            var f = d.dehydrated;
                                            f !== null && pn(f)
                                        }
                                    }
                                }
                                break;
                            case 19:
                            case 17:
                            case 21:
                            case 22:
                            case 23:
                            case 25:
                                break;
                            default:
                                throw Error(r(163))
                        }
                        vc || t.flags & 512 && Ec(t)
                    } catch (e) {
                        Kl(t, t.return, e)
                    }
                }
                if (t === e) {
                    W = null;
                    break
                }
                if (n = t.sibling, n !== null) {
                    n.return = t.return, W = n;
                    break
                }
                W = t.return
            }
        }

        function Uc(e) {
            for (; W !== null;) {
                var t = W;
                if (t === e) {
                    W = null;
                    break
                }
                var n = t.sibling;
                if (n !== null) {
                    n.return = t.return, W = n;
                    break
                }
                W = t.return
            }
        }

        function Wc(e) {
            for (; W !== null;) {
                var t = W;
                try {
                    switch (t.tag) {
                        case 0:
                        case 11:
                        case 15:
                            var n = t.return;
                            try {
                                Tc(4, t)
                            } catch (e) {
                                Kl(t, n, e)
                            }
                            break;
                        case 1:
                            var r = t.stateNode;
                            if (typeof r.componentDidMount == `function`) {
                                var i = t.return;
                                try {
                                    r.componentDidMount()
                                } catch (e) {
                                    Kl(t, i, e)
                                }
                            }
                            var a = t.return;
                            try {
                                Ec(t)
                            } catch (e) {
                                Kl(t, a, e)
                            }
                            break;
                        case 5:
                            var o = t.return;
                            try {
                                Ec(t)
                            } catch (e) {
                                Kl(t, o, e)
                            }
                    }
                } catch (e) {
                    Kl(t, t.return, e)
                }
                if (t === e) {
                    W = null;
                    break
                }
                var s = t.sibling;
                if (s !== null) {
                    s.return = t.return, W = s;
                    break
                }
                W = t.return
            }
        }
        var Gc = Math.ceil,
            Kc = S.ReactCurrentDispatcher,
            qc = S.ReactCurrentOwner,
            Jc = S.ReactCurrentBatchConfig,
            G = 0,
            Yc = null,
            Xc = null,
            Zc = 0,
            Qc = 0,
            $c = qi(0),
            el = 0,
            tl = null,
            nl = 0,
            rl = 0,
            il = 0,
            al = null,
            ol = null,
            sl = 0,
            cl = 1 / 0,
            ll = null,
            ul = !1,
            dl = null,
            fl = null,
            pl = !1,
            ml = null,
            hl = 0,
            gl = 0,
            _l = null,
            vl = -1,
            yl = 0;

        function bl() {
            return G & 6 ? _t() : vl === -1 ? vl = _t() : vl
        }

        function xl(e) {
            return e.mode & 1 ? G & 2 && Zc !== 0 ? Zc & -Zc : Ra.transition === null ? (e = z, e === 0 ? (e = window.event, e = e === void 0 ? 16 : xn(e.type), e) : e) : (yl === 0 && (yl = Rt()), yl) : 1
        }

        function Sl(e, t, n, i) {
            if (50 < gl) throw gl = 0, _l = null, Error(r(185));
            Bt(e, n, i), (!(G & 2) || e !== Yc) && (e === Yc && (!(G & 2) && (rl |= n), el === 4 && Ol(e, Zc)), Cl(e, i), n === 1 && G === 0 && !(t.mode & 1) && (cl = _t() + 500, sa && da()))
        }

        function Cl(e, t) {
            var n = e.callbackNode;
            It(e, t);
            var r = Pt(e, e === Yc ? Zc : 0);
            if (r === 0) n !== null && mt(n), e.callbackNode = null, e.callbackPriority = 0;
            else if (t = r & -r, e.callbackPriority !== t) {
                if (n != null && mt(n), t === 1) e.tag === 0 ? ua(kl.bind(null, e)) : la(kl.bind(null, e)), ki(function() {
                    !(G & 6) && da()
                }), n = null;
                else {
                    switch (Ut(r)) {
                        case 1:
                            n = yt;
                            break;
                        case 4:
                            n = bt;
                            break;
                        case 16:
                            n = xt;
                            break;
                        case 536870912:
                            n = Ct;
                            break;
                        default:
                            n = xt
                    }
                    n = Ql(n, wl.bind(null, e))
                }
                e.callbackPriority = t, e.callbackNode = n
            }
        }

        function wl(e, t) {
            if (vl = -1, yl = 0, G & 6) throw Error(r(327));
            var n = e.callbackNode;
            if (Wl() && e.callbackNode !== n) return null;
            var i = Pt(e, e === Yc ? Zc : 0);
            if (i === 0) return null;
            if (i & 30 || (i & e.expiredLanes) !== 0 || t) t = Ll(e, i);
            else {
                t = i;
                var a = G;
                G |= 2;
                var o = Fl();
                (Yc !== e || Zc !== t) && (ll = null, cl = _t() + 500, Nl(e, t));
                do try {
                    zl();
                    break
                } catch (t) {
                    Pl(e, t)
                }
                while (1);
                Ya(), Kc.current = o, G = a, Xc === null ? (Yc = null, Zc = 0, t = el) : t = 0
            }
            if (t !== 0) {
                if (t === 2 && (a = Lt(e), a !== 0 && (i = a, t = Tl(e, a))), t === 1) throw n = tl, Nl(e, 0), Ol(e, i), Cl(e, _t()), n;
                if (t === 6) Ol(e, i);
                else {
                    if (a = e.current.alternate, !(i & 30) && !Dl(a) && (t = Ll(e, i), t === 2 && (o = Lt(e), o !== 0 && (i = o, t = Tl(e, o))), t === 1)) throw n = tl, Nl(e, 0), Ol(e, i), Cl(e, _t()), n;
                    switch (e.finishedWork = a, e.finishedLanes = i, t) {
                        case 0:
                        case 1:
                            throw Error(r(345));
                        case 2:
                            Hl(e, ol, ll);
                            break;
                        case 3:
                            if (Ol(e, i), (i & 130023424) === i && (t = sl + 500 - _t(), 10 < t)) {
                                if (Pt(e, 0) !== 0) break;
                                if (a = e.suspendedLanes, (a & i) !== i) {
                                    bl(), e.pingedLanes |= e.suspendedLanes & a;
                                    break
                                }
                                e.timeoutHandle = Ei(Hl.bind(null, e, ol, ll), t);
                                break
                            }
                            Hl(e, ol, ll);
                            break;
                        case 4:
                            if (Ol(e, i), (i & 4194240) === i) break;
                            for (t = e.eventTimes, a = -1; 0 < i;) {
                                var s = 31 - Dt(i);
                                o = 1 << s, s = t[s], s > a && (a = s), i &= ~o
                            }
                            if (i = a, i = _t() - i, i = (120 > i ? 120 : 480 > i ? 480 : 1080 > i ? 1080 : 1920 > i ? 1920 : 3e3 > i ? 3e3 : 4320 > i ? 4320 : 1960 * Gc(i / 1960)) - i, 10 < i) {
                                e.timeoutHandle = Ei(Hl.bind(null, e, ol, ll), i);
                                break
                            }
                            Hl(e, ol, ll);
                            break;
                        case 5:
                            Hl(e, ol, ll);
                            break;
                        default:
                            throw Error(r(329))
                    }
                }
            }
            return Cl(e, _t()), e.callbackNode === n ? wl.bind(null, e) : null
        }

        function Tl(e, t) {
            var n = al;
            return e.current.memoizedState.isDehydrated && (Nl(e, t).flags |= 256), e = Ll(e, t), e !== 2 && (t = ol, ol = n, t !== null && El(t)), e
        }

        function El(e) {
            ol === null ? ol = e : ol.push.apply(ol, e)
        }

        function Dl(e) {
            for (var t = e;;) {
                if (t.flags & 16384) {
                    var n = t.updateQueue;
                    if (n !== null && (n = n.stores, n !== null))
                        for (var r = 0; r < n.length; r++) {
                            var i = n[r],
                                a = i.getSnapshot;
                            i = i.value;
                            try {
                                if (!jr(a(), i)) return !1
                            } catch {
                                return !1
                            }
                        }
                }
                if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
                else {
                    if (t === e) break;
                    for (; t.sibling === null;) {
                        if (t.return === null || t.return === e) return !0;
                        t = t.return
                    }
                    t.sibling.return = t.return, t = t.sibling
                }
            }
            return !0
        }

        function Ol(e, t) {
            for (t &= ~il, t &= ~rl, e.suspendedLanes |= t, e.pingedLanes &= ~t, e = e.expirationTimes; 0 < t;) {
                var n = 31 - Dt(t),
                    r = 1 << n;
                e[n] = -1, t &= ~r
            }
        }

        function kl(e) {
            if (G & 6) throw Error(r(327));
            Wl();
            var t = Pt(e, 0);
            if (!(t & 1)) return Cl(e, _t()), null;
            var n = Ll(e, t);
            if (e.tag !== 0 && n === 2) {
                var i = Lt(e);
                i !== 0 && (t = i, n = Tl(e, i))
            }
            if (n === 1) throw n = tl, Nl(e, 0), Ol(e, t), Cl(e, _t()), n;
            if (n === 6) throw Error(r(345));
            return e.finishedWork = e.current.alternate, e.finishedLanes = t, Hl(e, ol, ll), Cl(e, _t()), null
        }

        function Al(e, t) {
            var n = G;
            G |= 1;
            try {
                return e(t)
            } finally {
                G = n, G === 0 && (cl = _t() + 500, sa && da())
            }
        }

        function jl(e) {
            ml !== null && ml.tag === 0 && !(G & 6) && Wl();
            var t = G;
            G |= 1;
            var n = Jc.transition,
                r = z;
            try {
                if (Jc.transition = null, z = 1, e) return e()
            } finally {
                z = r, Jc.transition = n, G = t, !(G & 6) && da()
            }
        }

        function Ml() {
            Qc = $c.current, Ji($c)
        }

        function Nl(e, t) {
            e.finishedWork = null, e.finishedLanes = 0;
            var n = e.timeoutHandle;
            if (n !== -1 && (e.timeoutHandle = -1, Di(n)), Xc !== null)
                for (n = Xc.return; n !== null;) {
                    var r = n;
                    switch (wa(r), r.tag) {
                        case 1:
                            r = r.type.childContextTypes, r != null && ta();
                            break;
                        case 3:
                            yo(), Ji(Zi), Ji(Xi), To();
                            break;
                        case 5:
                            xo(r);
                            break;
                        case 4:
                            yo();
                            break;
                        case 13:
                            Ji(So);
                            break;
                        case 19:
                            Ji(So);
                            break;
                        case 10:
                            Xa(r.type._context);
                            break;
                        case 22:
                        case 23:
                            Ml()
                    }
                    n = n.return
                }
            if (Yc = e, Xc = e = ru(e.current, null), Zc = Qc = t, el = 0, tl = null, il = rl = nl = 0, ol = al = null, eo !== null) {
                for (t = 0; t < eo.length; t++)
                    if (n = eo[t], r = n.interleaved, r !== null) {
                        n.interleaved = null;
                        var i = r.next,
                            a = n.pending;
                        if (a !== null) {
                            var o = a.next;
                            a.next = i, r.next = o
                        }
                        n.pending = r
                    }
                eo = null
            }
            return e
        }

        function Pl(e, t) {
            do {
                var n = Xc;
                try {
                    if (Ya(), Eo.current = bs, Mo) {
                        for (var i = ko.memoizedState; i !== null;) {
                            var a = i.queue;
                            a !== null && (a.pending = null), i = i.next
                        }
                        Mo = !1
                    }
                    if (Oo = 0, jo = Ao = ko = null, No = !1, Po = 0, qc.current = null, n === null || n.return === null) {
                        el = 1, tl = t, Xc = null;
                        break
                    }
                    a: {
                        var o = e,
                            s = n.return,
                            c = n,
                            l = t;
                        if (t = Zc, c.flags |= 32768, typeof l == `object` && l && typeof l.then == `function`) {
                            var u = l,
                                d = c,
                                f = d.tag;
                            if (!(d.mode & 1) && (f === 0 || f === 11 || f === 15)) {
                                var p = d.alternate;
                                p ? (d.updateQueue = p.updateQueue, d.memoizedState = p.memoizedState, d.lanes = p.lanes) : (d.updateQueue = null, d.memoizedState = null)
                            }
                            var m = Rs(s);
                            if (m !== null) {
                                m.flags &= -257, zs(m, s, c, o, t), m.mode & 1 && Ls(o, u, t), t = m, l = u;
                                var h = t.updateQueue;
                                if (h === null) {
                                    var g = new Set;
                                    g.add(l), t.updateQueue = g
                                } else h.add(l);
                                break a
                            } else {
                                if (!(t & 1)) {
                                    Ls(o, u, t), Il();
                                    break a
                                }
                                l = Error(r(426))
                            }
                        } else if (Da && c.mode & 1) {
                            var _ = Rs(s);
                            if (_ !== null) {
                                !(_.flags & 65536) && (_.flags |= 256), zs(_, s, c, o, t), La(js(l, c));
                                break a
                            }
                        }
                        o = l = js(l, c),
                        el !== 4 && (el = 2),
                        al === null ? al = [o] : al.push(o),
                        o = s;do {
                            switch (o.tag) {
                                case 3:
                                    o.flags |= 65536, t &= -t, o.lanes |= t;
                                    var v = Fs(o, l, t);
                                    lo(o, v);
                                    break a;
                                case 1:
                                    c = l;
                                    var y = o.type,
                                        b = o.stateNode;
                                    if (!(o.flags & 128) && (typeof y.getDerivedStateFromError == `function` || b !== null && typeof b.componentDidCatch == `function` && (fl === null || !fl.has(b)))) {
                                        o.flags |= 65536, t &= -t, o.lanes |= t;
                                        var x = Is(o, c, t);
                                        lo(o, x);
                                        break a
                                    }
                            }
                            o = o.return
                        } while (o !== null)
                    }
                    Vl(n)
                } catch (e) {
                    t = e, Xc === n && n !== null && (Xc = n = n.return);
                    continue
                }
                break
            } while (1)
        }

        function Fl() {
            var e = Kc.current;
            return Kc.current = bs, e === null ? bs : e
        }

        function Il() {
            (el === 0 || el === 3 || el === 2) && (el = 4), Yc === null || !(nl & 268435455) && !(rl & 268435455) || Ol(Yc, Zc)
        }

        function Ll(e, t) {
            var n = G;
            G |= 2;
            var i = Fl();
            (Yc !== e || Zc !== t) && (ll = null, Nl(e, t));
            do try {
                Rl();
                break
            } catch (t) {
                Pl(e, t)
            }
            while (1);
            if (Ya(), G = n, Kc.current = i, Xc !== null) throw Error(r(261));
            return Yc = null, Zc = 0, el
        }

        function Rl() {
            for (; Xc !== null;) Bl(Xc)
        }

        function zl() {
            for (; Xc !== null && !ht();) Bl(Xc)
        }

        function Bl(e) {
            var t = Zl(e.alternate, e, Qc);
            e.memoizedProps = e.pendingProps, t === null ? Vl(e) : Xc = t, qc.current = null
        }

        function Vl(e) {
            var t = e;
            do {
                var n = t.alternate;
                if (e = t.return, t.flags & 32768) {
                    if (n = gc(n, t), n !== null) {
                        n.flags &= 32767, Xc = n;
                        return
                    }
                    if (e !== null) e.flags |= 32768, e.subtreeFlags = 0, e.deletions = null;
                    else {
                        el = 6, Xc = null;
                        return
                    }
                } else if (n = hc(n, t, Qc), n !== null) {
                    Xc = n;
                    return
                }
                if (t = t.sibling, t !== null) {
                    Xc = t;
                    return
                }
                Xc = t = e
            } while (t !== null);
            el === 0 && (el = 5)
        }

        function Hl(e, t, n) {
            var r = z,
                i = Jc.transition;
            try {
                Jc.transition = null, z = 1, Ul(e, t, n, r)
            } finally {
                Jc.transition = i, z = r
            }
            return null
        }

        function Ul(e, t, n, i) {
            do Wl(); while (ml !== null);
            if (G & 6) throw Error(r(327));
            n = e.finishedWork;
            var a = e.finishedLanes;
            if (n === null) return null;
            if (e.finishedWork = null, e.finishedLanes = 0, n === e.current) throw Error(r(177));
            e.callbackNode = null, e.callbackPriority = 0;
            var o = n.lanes | n.childLanes;
            if (Vt(e, o), e === Yc && (Xc = Yc = null, Zc = 0), !(n.subtreeFlags & 2064) && !(n.flags & 2064) || pl || (pl = !0, Ql(xt, function() {
                    return Wl(), null
                })), o = (n.flags & 15990) != 0, n.subtreeFlags & 15990 || o) {
                o = Jc.transition, Jc.transition = null;
                var s = z;
                z = 1;
                var c = G;
                G |= 4, qc.current = null, Cc(e, n), Rc(n, e), Rr(wi), hn = !!Ci, wi = Ci = null, e.current = n, Bc(n, e, a), gt(), G = c, z = s, Jc.transition = o
            } else e.current = n;
            if (pl && (pl = !1, ml = e, hl = a), o = e.pendingLanes, o === 0 && (fl = null), Et(n.stateNode, i), Cl(e, _t()), t !== null)
                for (i = e.onRecoverableError, n = 0; n < t.length; n++) a = t[n], i(a.value, {
                    componentStack: a.stack,
                    digest: a.digest
                });
            if (ul) throw ul = !1, e = dl, dl = null, e;
            return hl & 1 && e.tag !== 0 && Wl(), o = e.pendingLanes, o & 1 ? e === _l ? gl++ : (gl = 0, _l = e) : gl = 0, da(), null
        }

        function Wl() {
            if (ml !== null) {
                var e = Ut(hl),
                    t = Jc.transition,
                    n = z;
                try {
                    if (Jc.transition = null, z = 16 > e ? 16 : e, ml === null) var i = !1;
                    else {
                        if (e = ml, ml = null, hl = 0, G & 6) throw Error(r(331));
                        var a = G;
                        for (G |= 4, W = e.current; W !== null;) {
                            var o = W,
                                s = o.child;
                            if (W.flags & 16) {
                                var c = o.deletions;
                                if (c !== null) {
                                    for (var l = 0; l < c.length; l++) {
                                        var u = c[l];
                                        for (W = u; W !== null;) {
                                            var d = W;
                                            switch (d.tag) {
                                                case 0:
                                                case 11:
                                                case 15:
                                                    wc(8, d, o)
                                            }
                                            var f = d.child;
                                            if (f !== null) f.return = d, W = f;
                                            else
                                                for (; W !== null;) {
                                                    d = W;
                                                    var p = d.sibling,
                                                        m = d.return;
                                                    if (Dc(d), d === u) {
                                                        W = null;
                                                        break
                                                    }
                                                    if (p !== null) {
                                                        p.return = m, W = p;
                                                        break
                                                    }
                                                    W = m
                                                }
                                        }
                                    }
                                    var h = o.alternate;
                                    if (h !== null) {
                                        var g = h.child;
                                        if (g !== null) {
                                            h.child = null;
                                            do {
                                                var _ = g.sibling;
                                                g.sibling = null, g = _
                                            } while (g !== null)
                                        }
                                    }
                                    W = o
                                }
                            }
                            if (o.subtreeFlags & 2064 && s !== null) s.return = o, W = s;
                            else b: for (; W !== null;) {
                                if (o = W, o.flags & 2048) switch (o.tag) {
                                    case 0:
                                    case 11:
                                    case 15:
                                        wc(9, o, o.return)
                                }
                                var v = o.sibling;
                                if (v !== null) {
                                    v.return = o.return, W = v;
                                    break b
                                }
                                W = o.return
                            }
                        }
                        var y = e.current;
                        for (W = y; W !== null;) {
                            s = W;
                            var b = s.child;
                            if (s.subtreeFlags & 2064 && b !== null) b.return = s, W = b;
                            else b: for (s = y; W !== null;) {
                                if (c = W, c.flags & 2048) try {
                                    switch (c.tag) {
                                        case 0:
                                        case 11:
                                        case 15:
                                            Tc(9, c)
                                    }
                                } catch (e) {
                                    Kl(c, c.return, e)
                                }
                                if (c === s) {
                                    W = null;
                                    break b
                                }
                                var x = c.sibling;
                                if (x !== null) {
                                    x.return = c.return, W = x;
                                    break b
                                }
                                W = c.return
                            }
                        }
                        if (G = a, da(), Tt && typeof Tt.onPostCommitFiberRoot == `function`) try {
                            Tt.onPostCommitFiberRoot(wt, e)
                        } catch {}
                        i = !0
                    }
                    return i
                } finally {
                    z = n, Jc.transition = t
                }
            }
            return !1
        }

        function Gl(e, t, n) {
            t = js(n, t), t = Fs(e, t, 1), e = so(e, t, 1), t = bl(), e !== null && (Bt(e, 1, t), Cl(e, t))
        }

        function Kl(e, t, n) {
            if (e.tag === 3) Gl(e, e, n);
            else
                for (; t !== null;) {
                    if (t.tag === 3) {
                        Gl(t, e, n);
                        break
                    } else if (t.tag === 1) {
                        var r = t.stateNode;
                        if (typeof t.type.getDerivedStateFromError == `function` || typeof r.componentDidCatch == `function` && (fl === null || !fl.has(r))) {
                            e = js(n, e), e = Is(t, e, 1), t = so(t, e, 1), e = bl(), t !== null && (Bt(t, 1, e), Cl(t, e));
                            break
                        }
                    }
                    t = t.return
                }
        }

        function ql(e, t, n) {
            var r = e.pingCache;
            r !== null && r.delete(t), t = bl(), e.pingedLanes |= e.suspendedLanes & n, Yc === e && (Zc & n) === n && (el === 4 || el === 3 && (Zc & 130023424) === Zc && 500 > _t() - sl ? Nl(e, 0) : il |= n), Cl(e, t)
        }

        function Jl(e, t) {
            t === 0 && (e.mode & 1 ? (t = Mt, Mt <<= 1, !(Mt & 130023424) && (Mt = 4194304)) : t = 1);
            var n = bl();
            e = H(e, t), e !== null && (Bt(e, t, n), Cl(e, n))
        }

        function Yl(e) {
            var t = e.memoizedState,
                n = 0;
            t !== null && (n = t.retryLane), Jl(e, n)
        }

        function Xl(e, t) {
            var n = 0;
            switch (e.tag) {
                case 13:
                    var i = e.stateNode,
                        a = e.memoizedState;
                    a !== null && (n = a.retryLane);
                    break;
                case 19:
                    i = e.stateNode;
                    break;
                default:
                    throw Error(r(314))
            }
            i !== null && i.delete(t), Jl(e, n)
        }
        var Zl = function(e, t, n) {
            if (e !== null)
                if (e.memoizedProps !== t.pendingProps || Zi.current) Vs = !0;
                else {
                    if ((e.lanes & n) === 0 && !(t.flags & 128)) return Vs = !1, uc(e, t, n);
                    Vs = !!(e.flags & 131072)
                }
            else Vs = !1, Da && t.flags & 1048576 && Sa(t, ha, t.index);
            switch (t.lanes = 0, t.tag) {
                case 2:
                    var i = t.type;
                    cc(e, t), e = t.pendingProps;
                    var a = $i(t, Xi.current);
                    Qa(t, n), a = Ro(null, t, i, e, a, n);
                    var o = zo();
                    return t.flags |= 1, typeof a == `object` && a && typeof a.render == `function` && a.$$typeof === void 0 ? (t.tag = 1, t.memoizedState = null, t.updateQueue = null, ea(i) ? (o = !0, ia(t)) : o = !1, t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, io(t), a.updater = Es, t.stateNode = a, a._reactInternals = t, As(t, i, e, n), t = Xs(null, t, i, !0, o, n)) : (t.tag = 0, Da && o && Ca(t), Hs(null, t, a, n), t = t.child), t;
                case 16:
                    i = t.elementType;
                    a: {
                        switch (cc(e, t), e = t.pendingProps, a = i._init, i = a(i._payload), t.type = i, a = t.tag = nu(i), e = ws(i, e), a) {
                            case 0:
                                t = Js(null, t, i, e, n);
                                break a;
                            case 1:
                                t = Ys(null, t, i, e, n);
                                break a;
                            case 11:
                                t = Us(null, t, i, e, n);
                                break a;
                            case 14:
                                t = Ws(null, t, i, ws(i.type, e), n);
                                break a
                        }
                        throw Error(r(306, i, ``))
                    }
                    return t;
                case 0:
                    return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : ws(i, a), Js(e, t, i, a, n);
                case 1:
                    return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : ws(i, a), Ys(e, t, i, a, n);
                case 3:
                    a: {
                        if (Zs(t), e === null) throw Error(r(387));i = t.pendingProps,
                        o = t.memoizedState,
                        a = o.element,
                        ao(e, t),
                        uo(t, i, null, n);
                        var s = t.memoizedState;
                        if (i = s.element, o.isDehydrated)
                            if (o = {
                                    element: i,
                                    isDehydrated: !1,
                                    cache: s.cache,
                                    pendingSuspenseBoundaries: s.pendingSuspenseBoundaries,
                                    transitions: s.transitions
                                }, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
                                a = js(Error(r(423)), t), t = Qs(e, t, i, n, a);
                                break a
                            } else if (i !== a) {
                            a = js(Error(r(424)), t), t = Qs(e, t, i, n, a);
                            break a
                        } else
                            for (Ea = Mi(t.stateNode.containerInfo.firstChild), Ta = t, Da = !0, Oa = null, n = Wa(t, null, i, n), t.child = n; n;) n.flags = n.flags & -3 | 4096, n = n.sibling;
                        else {
                            if (Ia(), i === a) {
                                t = lc(e, t, n);
                                break a
                            }
                            Hs(e, t, i, n)
                        }
                        t = t.child
                    }
                    return t;
                case 5:
                    return bo(t), e === null && Ma(t), i = t.type, a = t.pendingProps, o = e === null ? null : e.memoizedProps, s = a.children, Ti(i, a) ? s = null : o !== null && Ti(i, o) && (t.flags |= 32), qs(e, t), Hs(e, t, s, n), t.child;
                case 6:
                    return e === null && Ma(t), null;
                case 13:
                    return tc(e, t, n);
                case 4:
                    return vo(t, t.stateNode.containerInfo), i = t.pendingProps, e === null ? t.child = Ua(t, null, i, n) : Hs(e, t, i, n), t.child;
                case 11:
                    return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : ws(i, a), Us(e, t, i, a, n);
                case 7:
                    return Hs(e, t, t.pendingProps, n), t.child;
                case 8:
                    return Hs(e, t, t.pendingProps.children, n), t.child;
                case 12:
                    return Hs(e, t, t.pendingProps.children, n), t.child;
                case 10:
                    a: {
                        if (i = t.type._context, a = t.pendingProps, o = t.memoizedProps, s = a.value, V(Ga, i._currentValue), i._currentValue = s, o !== null)
                            if (jr(o.value, s)) {
                                if (o.children === a.children && !Zi.current) {
                                    t = lc(e, t, n);
                                    break a
                                }
                            } else
                                for (o = t.child, o !== null && (o.return = t); o !== null;) {
                                    var c = o.dependencies;
                                    if (c !== null) {
                                        s = o.child;
                                        for (var l = c.firstContext; l !== null;) {
                                            if (l.context === i) {
                                                if (o.tag === 1) {
                                                    l = oo(-1, n & -n), l.tag = 2;
                                                    var u = o.updateQueue;
                                                    if (u !== null) {
                                                        u = u.shared;
                                                        var d = u.pending;
                                                        d === null ? l.next = l : (l.next = d.next, d.next = l), u.pending = l
                                                    }
                                                }
                                                o.lanes |= n, l = o.alternate, l !== null && (l.lanes |= n), Za(o.return, n, t), c.lanes |= n;
                                                break
                                            }
                                            l = l.next
                                        }
                                    } else if (o.tag === 10) s = o.type === t.type ? null : o.child;
                                    else if (o.tag === 18) {
                                        if (s = o.return, s === null) throw Error(r(341));
                                        s.lanes |= n, c = s.alternate, c !== null && (c.lanes |= n), Za(s, n, t), s = o.sibling
                                    } else s = o.child;
                                    if (s !== null) s.return = o;
                                    else
                                        for (s = o; s !== null;) {
                                            if (s === t) {
                                                s = null;
                                                break
                                            }
                                            if (o = s.sibling, o !== null) {
                                                o.return = s.return, s = o;
                                                break
                                            }
                                            s = s.return
                                        }
                                    o = s
                                }
                        Hs(e, t, a.children, n),
                        t = t.child
                    }
                    return t;
                case 9:
                    return a = t.type, i = t.pendingProps.children, Qa(t, n), a = $a(a), i = i(a), t.flags |= 1, Hs(e, t, i, n), t.child;
                case 14:
                    return i = t.type, a = ws(i, t.pendingProps), a = ws(i.type, a), Ws(e, t, i, a, n);
                case 15:
                    return Gs(e, t, t.type, t.pendingProps, n);
                case 17:
                    return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : ws(i, a), cc(e, t), t.tag = 1, ea(i) ? (e = !0, ia(t)) : e = !1, Qa(t, n), Os(t, i, a), As(t, i, a, n), Xs(null, t, i, !0, e, n);
                case 19:
                    return sc(e, t, n);
                case 22:
                    return Ks(e, t, n)
            }
            throw Error(r(156, t.tag))
        };

        function Ql(e, t) {
            return pt(e, t)
        }

        function $l(e, t, n, r) {
            this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null
        }

        function eu(e, t, n, r) {
            return new $l(e, t, n, r)
        }

        function tu(e) {
            return e = e.prototype, !(!e || !e.isReactComponent)
        }

        function nu(e) {
            if (typeof e == `function`) return +!!tu(e);
            if (e != null) {
                if (e = e.$$typeof, e === A) return 11;
                if (e === j) return 14
            }
            return 2
        }

        function ru(e, t) {
            var n = e.alternate;
            return n === null ? (n = eu(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 14680064, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
                lanes: t.lanes,
                firstContext: t.firstContext
            }, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n
        }

        function iu(e, t, n, i, a, o) {
            var s = 2;
            if (i = e, typeof e == `function`) tu(e) && (s = 1);
            else if (typeof e == `string`) s = 5;
            else a: switch (e) {
                case T:
                    return au(n.children, a, o, t);
                case E:
                    s = 8, a |= 8;
                    break;
                case D:
                    return e = eu(12, n, t, a | 2), e.elementType = D, e.lanes = o, e;
                case ee:
                    return e = eu(13, n, t, a), e.elementType = ee, e.lanes = o, e;
                case te:
                    return e = eu(19, n, t, a), e.elementType = te, e.lanes = o, e;
                case ne:
                    return ou(n, a, o, t);
                default:
                    if (typeof e == `object` && e) switch (e.$$typeof) {
                        case O:
                            s = 10;
                            break a;
                        case k:
                            s = 9;
                            break a;
                        case A:
                            s = 11;
                            break a;
                        case j:
                            s = 14;
                            break a;
                        case M:
                            s = 16, i = null;
                            break a
                    }
                    throw Error(r(130, e == null ? e : typeof e, ``))
            }
            return t = eu(s, n, t, a), t.elementType = e, t.type = i, t.lanes = o, t
        }

        function au(e, t, n, r) {
            return e = eu(7, e, r, t), e.lanes = n, e
        }

        function ou(e, t, n, r) {
            return e = eu(22, e, r, t), e.elementType = ne, e.lanes = n, e.stateNode = {
                isHidden: !1
            }, e
        }

        function su(e, t, n) {
            return e = eu(6, e, null, t), e.lanes = n, e
        }

        function cu(e, t, n) {
            return t = eu(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
                containerInfo: e.containerInfo,
                pendingChildren: null,
                implementation: e.implementation
            }, t
        }

        function lu(e, t, n, r, i) {
            this.tag = t, this.containerInfo = e, this.finishedWork = this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.pendingContext = this.context = null, this.callbackPriority = 0, this.eventTimes = zt(0), this.expirationTimes = zt(-1), this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = zt(0), this.identifierPrefix = r, this.onRecoverableError = i, this.mutableSourceEagerHydrationData = null
        }

        function uu(e, t, n, r, i, a, o, s, c) {
            return e = new lu(e, t, n, s, c), t === 1 ? (t = 1, !0 === a && (t |= 8)) : t = 0, a = eu(3, null, null, t), e.current = a, a.stateNode = e, a.memoizedState = {
                element: r,
                isDehydrated: n,
                cache: null,
                transitions: null,
                pendingSuspenseBoundaries: null
            }, io(a), e
        }

        function du(e, t, n) {
            var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
            return {
                $$typeof: w,
                key: r == null ? null : `` + r,
                children: e,
                containerInfo: t,
                implementation: n
            }
        }

        function fu(e) {
            if (!e) return Yi;
            e = e._reactInternals;
            a: {
                if (st(e) !== e || e.tag !== 1) throw Error(r(170));
                var t = e;do {
                    switch (t.tag) {
                        case 3:
                            t = t.stateNode.context;
                            break a;
                        case 1:
                            if (ea(t.type)) {
                                t = t.stateNode.__reactInternalMemoizedMergedChildContext;
                                break a
                            }
                    }
                    t = t.return
                } while (t !== null);
                throw Error(r(171))
            }
            if (e.tag === 1) {
                var n = e.type;
                if (ea(n)) return ra(e, n, t)
            }
            return t
        }

        function pu(e, t, n, r, i, a, o, s, c) {
            return e = uu(n, r, !0, e, i, a, o, s, c), e.context = fu(null), n = e.current, r = bl(), i = xl(n), a = oo(r, i), a.callback = t ? ? null, so(n, a, i), e.current.lanes = i, Bt(e, i, r), Cl(e, r), e
        }

        function mu(e, t, n, r) {
            var i = t.current,
                a = bl(),
                o = xl(i);
            return n = fu(n), t.context === null ? t.context = n : t.pendingContext = n, t = oo(a, o), t.payload = {
                element: e
            }, r = r === void 0 ? null : r, r !== null && (t.callback = r), e = so(i, t, o), e !== null && (Sl(e, i, o, a), co(e, i, o)), o
        }

        function hu(e) {
            if (e = e.current, !e.child) return null;
            switch (e.child.tag) {
                case 5:
                    return e.child.stateNode;
                default:
                    return e.child.stateNode
            }
        }

        function gu(e, t) {
            if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
                var n = e.retryLane;
                e.retryLane = n !== 0 && n < t ? n : t
            }
        }

        function _u(e, t) {
            gu(e, t), (e = e.alternate) && gu(e, t)
        }

        function vu() {
            return null
        }
        var yu = typeof reportError == `function` ? reportError : function(e) {
            console.error(e)
        };

        function bu(e) {
            this._internalRoot = e
        }
        xu.prototype.render = bu.prototype.render = function(e) {
            var t = this._internalRoot;
            if (t === null) throw Error(r(409));
            mu(e, t, null, null)
        }, xu.prototype.unmount = bu.prototype.unmount = function() {
            var e = this._internalRoot;
            if (e !== null) {
                this._internalRoot = null;
                var t = e.containerInfo;
                jl(function() {
                    mu(null, e, null, null)
                }), t[Li] = null
            }
        };

        function xu(e) {
            this._internalRoot = e
        }
        xu.prototype.unstable_scheduleHydration = function(e) {
            if (e) {
                var t = qt();
                e = {
                    blockedOn: null,
                    target: e,
                    priority: t
                };
                for (var n = 0; n < nn.length && t !== 0 && t < nn[n].priority; n++);
                nn.splice(n, 0, e), n === 0 && cn(e)
            }
        };

        function Su(e) {
            return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11)
        }

        function Cu(e) {
            return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11 && (e.nodeType !== 8 || e.nodeValue !== ` react-mount-point-unstable `))
        }

        function K() {}

        function q(e, t, n, r, i) {
            if (i) {
                if (typeof r == `function`) {
                    var a = r;
                    r = function() {
                        var e = hu(o);
                        a.call(e)
                    }
                }
                var o = pu(t, r, e, 0, null, !1, !1, ``, K);
                return e._reactRootContainer = o, e[Li] = o.current, di(e.nodeType === 8 ? e.parentNode : e), jl(), o
            }
            for (; i = e.lastChild;) e.removeChild(i);
            if (typeof r == `function`) {
                var s = r;
                r = function() {
                    var e = hu(c);
                    s.call(e)
                }
            }
            var c = uu(e, 0, !1, null, null, !1, !1, ``, K);
            return e._reactRootContainer = c, e[Li] = c.current, di(e.nodeType === 8 ? e.parentNode : e), jl(function() {
                mu(t, c, n, r)
            }), c
        }

        function wu(e, t, n, r, i) {
            var a = n._reactRootContainer;
            if (a) {
                var o = a;
                if (typeof i == `function`) {
                    var s = i;
                    i = function() {
                        var e = hu(o);
                        s.call(e)
                    }
                }
                mu(t, o, e, i)
            } else o = q(n, t, e, i, r);
            return hu(o)
        }
        Wt = function(e) {
            switch (e.tag) {
                case 3:
                    var t = e.stateNode;
                    if (t.current.memoizedState.isDehydrated) {
                        var n = Nt(t.pendingLanes);
                        n !== 0 && (Ht(t, n | 1), Cl(t, _t()), !(G & 6) && (cl = _t() + 500, da()))
                    }
                    break;
                case 13:
                    jl(function() {
                        var t = H(e, 1);
                        t !== null && Sl(t, e, 1, bl())
                    }), _u(e, 1)
            }
        }, Gt = function(e) {
            if (e.tag === 13) {
                var t = H(e, 134217728);
                t !== null && Sl(t, e, 134217728, bl()), _u(e, 134217728)
            }
        }, Kt = function(e) {
            if (e.tag === 13) {
                var t = xl(e),
                    n = H(e, t);
                n !== null && Sl(n, e, t, bl()), _u(e, t)
            }
        }, qt = function() {
            return z
        }, Jt = function(e, t) {
            var n = z;
            try {
                return z = e, t()
            } finally {
                z = n
            }
        }, Ve = function(e, t, n) {
            switch (t) {
                case `input`:
                    if (ve(e, n), t = n.name, n.type === `radio` && t != null) {
                        for (n = e; n.parentNode;) n = n.parentNode;
                        for (n = n.querySelectorAll(`input[name=` + JSON.stringify(`` + t) + `][type="radio"]`), t = 0; t < n.length; t++) {
                            var i = n[t];
                            if (i !== e && i.form === e.form) {
                                var a = Wi(i);
                                if (!a) throw Error(r(90));
                                pe(i), ve(i, a)
                            }
                        }
                    }
                    break;
                case `textarea`:
                    Te(e, n);
                    break;
                case `select`:
                    t = n.value, t != null && Se(e, !!n.multiple, t, !1)
            }
        }, Ke = Al, qe = jl;
        var Tu = {
                usingClientEntryPoint: !1,
                Events: [Hi, Ui, Wi, Ge, R, Al]
            },
            J = {
                findFiberByHostInstance: Vi,
                bundleType: 0,
                version: `18.3.1`,
                rendererPackageName: `react-dom`
            },
            Y = {
                bundleType: J.bundleType,
                version: J.version,
                rendererPackageName: J.rendererPackageName,
                rendererConfig: J.rendererConfig,
                overrideHookState: null,
                overrideHookStateDeletePath: null,
                overrideHookStateRenamePath: null,
                overrideProps: null,
                overridePropsDeletePath: null,
                overridePropsRenamePath: null,
                setErrorHandler: null,
                setSuspenseHandler: null,
                scheduleUpdate: null,
                currentDispatcherRef: S.ReactCurrentDispatcher,
                findHostInstanceByFiber: function(e) {
                    return e = dt(e), e === null ? null : e.stateNode
                },
                findFiberByHostInstance: J.findFiberByHostInstance || vu,
                findHostInstancesForRefresh: null,
                scheduleRefresh: null,
                scheduleRoot: null,
                setRefreshHandler: null,
                getCurrentFiber: null,
                reconcilerVersion: `18.3.1-next-f1338f8080-20240426`
            };
        if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u`) {
            var Eu = __REACT_DEVTOOLS_GLOBAL_HOOK__;
            if (!Eu.isDisabled && Eu.supportsFiber) try {
                wt = Eu.inject(Y), Tt = Eu
            } catch {}
        }
        e.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = Tu, e.createPortal = function(e, t) {
            var n = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
            if (!Su(t)) throw Error(r(200));
            return du(e, t, null, n)
        }, e.createRoot = function(e, t) {
            if (!Su(e)) throw Error(r(299));
            var n = !1,
                i = ``,
                a = yu;
            return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (i = t.identifierPrefix), t.onRecoverableError !== void 0 && (a = t.onRecoverableError)), t = uu(e, 1, !1, null, null, n, !1, i, a), e[Li] = t.current, di(e.nodeType === 8 ? e.parentNode : e), new bu(t)
        }, e.findDOMNode = function(e) {
            if (e == null) return null;
            if (e.nodeType === 1) return e;
            var t = e._reactInternals;
            if (t === void 0) throw typeof e.render == `function` ? Error(r(188)) : (e = Object.keys(e).join(`,`), Error(r(268, e)));
            return e = dt(t), e = e === null ? null : e.stateNode, e
        }, e.flushSync = function(e) {
            return jl(e)
        }, e.hydrate = function(e, t, n) {
            if (!Cu(t)) throw Error(r(200));
            return wu(null, e, t, !0, n)
        }, e.hydrateRoot = function(e, t, n) {
            if (!Su(e)) throw Error(r(405));
            var i = n != null && n.hydratedSources || null,
                a = !1,
                o = ``,
                s = yu;
            if (n != null && (!0 === n.unstable_strictMode && (a = !0), n.identifierPrefix !== void 0 && (o = n.identifierPrefix), n.onRecoverableError !== void 0 && (s = n.onRecoverableError)), t = pu(t, null, e, 1, n ? ? null, a, !1, o, s), e[Li] = t.current, di(e), i)
                for (e = 0; e < i.length; e++) n = i[e], a = n._getVersion, a = a(n._source), t.mutableSourceEagerHydrationData == null ? t.mutableSourceEagerHydrationData = [n, a] : t.mutableSourceEagerHydrationData.push(n, a);
            return new xu(t)
        }, e.render = function(e, t, n) {
            if (!Cu(t)) throw Error(r(200));
            return wu(null, e, t, !1, n)
        }, e.unmountComponentAtNode = function(e) {
            if (!Cu(e)) throw Error(r(40));
            return e._reactRootContainer ? (jl(function() {
                wu(null, null, e, !1, function() {
                    e._reactRootContainer = null, e[Li] = null
                })
            }), !0) : !1
        }, e.unstable_batchedUpdates = Al, e.unstable_renderSubtreeIntoContainer = function(e, t, n, i) {
            if (!Cu(n)) throw Error(r(200));
            if (e == null || e._reactInternals === void 0) throw Error(r(38));
            return wu(e, t, n, !1, i)
        }, e.version = `18.3.1-next-f1338f8080-20240426`
    })),
    Ne = o(((e, t) => {
        function n() {
            if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > `u` || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != `function`)) try {
                __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n)
            } catch (e) {
                console.error(e)
            }
        }
        n(), t.exports = Me()
    })),
    Pe = c(Ne());

function Fe() {
    return Fe = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var n = arguments[t];
            for (var r in n)({}).hasOwnProperty.call(n, r) && (e[r] = n[r])
        }
        return e
    }, Fe.apply(null, arguments)
}
var Ie;
(function(e) {
    e.Pop = `POP`, e.Push = `PUSH`, e.Replace = `REPLACE`
})(Ie || = {});
var Le = `popstate`;

function Re(e) {
    e === void 0 && (e = {});

    function t(e, t) {
        let {
            pathname: n,
            search: r,
            hash: i
        } = e.location;
        return He(``, {
            pathname: n,
            search: r,
            hash: i
        }, t.state && t.state.usr || null, t.state && t.state.key || `default`)
    }

    function n(e, t) {
        return typeof t == `string` ? t : Ue(t)
    }
    return Ge(t, n, null, e)
}

function L(e, t) {
    if (e === !1 || e == null) throw Error(t)
}

function ze(e, t) {
    if (!e) {
        typeof console < `u` && console.warn(t);
        try {
            throw Error(t)
        } catch {}
    }
}

function Be() {
    return Math.random().toString(36).substr(2, 8)
}

function Ve(e, t) {
    return {
        usr: e.state,
        key: e.key,
        idx: t
    }
}

function He(e, t, n, r) {
    return n === void 0 && (n = null), Fe({
        pathname: typeof e == `string` ? e : e.pathname,
        search: ``,
        hash: ``
    }, typeof t == `string` ? We(t) : t, {
        state: n,
        key: t && t.key || r || Be()
    })
}

function Ue(e) {
    let {
        pathname: t = `/`,
        search: n = ``,
        hash: r = ``
    } = e;
    return n && n !== `?` && (t += n.charAt(0) === `?` ? n : `?` + n), r && r !== `#` && (t += r.charAt(0) === `#` ? r : `#` + r), t
}

function We(e) {
    let t = {};
    if (e) {
        let n = e.indexOf(`#`);
        n >= 0 && (t.hash = e.substr(n), e = e.substr(0, n));
        let r = e.indexOf(`?`);
        r >= 0 && (t.search = e.substr(r), e = e.substr(0, r)), e && (t.pathname = e)
    }
    return t
}

function Ge(e, t, n, r) {
    r === void 0 && (r = {});
    let {
        window: i = document.defaultView,
        v5Compat: a = !1
    } = r, o = i.history, s = Ie.Pop, c = null, l = u();
    l ? ? (l = 0, o.replaceState(Fe({}, o.state, {
        idx: l
    }), ``));

    function u() {
        return (o.state || {
            idx: null
        }).idx
    }

    function d() {
        s = Ie.Pop;
        let e = u(),
            t = e == null ? null : e - l;
        l = e, c && c({
            action: s,
            location: h.location,
            delta: t
        })
    }

    function f(e, t) {
        s = Ie.Push;
        let r = He(h.location, e, t);
        n && n(r, e), l = u() + 1;
        let d = Ve(r, l),
            f = h.createHref(r);
        try {
            o.pushState(d, ``, f)
        } catch (e) {
            if (e instanceof DOMException && e.name === `DataCloneError`) throw e;
            i.location.assign(f)
        }
        a && c && c({
            action: s,
            location: h.location,
            delta: 1
        })
    }

    function p(e, t) {
        s = Ie.Replace;
        let r = He(h.location, e, t);
        n && n(r, e), l = u();
        let i = Ve(r, l),
            d = h.createHref(r);
        o.replaceState(i, ``, d), a && c && c({
            action: s,
            location: h.location,
            delta: 0
        })
    }

    function m(e) {
        let t = i.location.origin === `null` ? i.location.href : i.location.origin,
            n = typeof e == `string` ? e : Ue(e);
        return n = n.replace(/ $/, `%20`), L(t, `No window.location.(origin|href) available to create URL for href: ` + n), new URL(n, t)
    }
    let h = {
        get action() {
            return s
        },
        get location() {
            return e(i, o)
        },
        listen(e) {
            if (c) throw Error(`A history only accepts one active listener`);
            return i.addEventListener(Le, d), c = e, () => {
                i.removeEventListener(Le, d), c = null
            }
        },
        createHref(e) {
            return t(i, e)
        },
        createURL: m,
        encodeLocation(e) {
            let t = m(e);
            return {
                pathname: t.pathname,
                search: t.search,
                hash: t.hash
            }
        },
        push: f,
        replace: p,
        go(e) {
            return o.go(e)
        }
    };
    return h
}
var R;
(function(e) {
    e.data = `data`, e.deferred = `deferred`, e.redirect = `redirect`, e.error = `error`
})(R || = {});
var Ke = new Set([`lazy`, `caseSensitive`, `path`, `id`, `index`, `children`]);

function qe(e) {
    return e.index === !0
}

function Je(e, t, n, r) {
    return n === void 0 && (n = []), r === void 0 && (r = {}), e.map((e, i) => {
        let a = [...n, String(i)],
            o = typeof e.id == `string` ? e.id : a.join(`-`);
        if (L(e.index !== !0 || !e.children, `Cannot specify children on an index route`), L(!r[o], `Found a route id collision on id "` + o + `".  Route id's must be globally unique within Data Router usages`), qe(e)) {
            let n = Fe({}, e, t(e), {
                id: o
            });
            return r[o] = n, n
        } else {
            let n = Fe({}, e, t(e), {
                id: o,
                children: void 0
            });
            return r[o] = n, e.children && (n.children = Je(e.children, t, a, r)), n
        }
    })
}

function Ye(e, t, n) {
    return n === void 0 && (n = `/`), Xe(e, t, n, !1)
}

function Xe(e, t, n, r) {
    let i = mt((typeof t == `string` ? We(t) : t).pathname || `/`, n);
    if (i == null) return null;
    let a = Qe(e);
    et(a);
    let o = null,
        s = pt(i);
    for (let e = 0; o == null && e < a.length; ++e) o = ut(a[e], s, r);
    return o
}

function Ze(e, t) {
    let {
        route: n,
        pathname: r,
        params: i
    } = e;
    return {
        id: n.id,
        pathname: r,
        params: i,
        data: t[n.id],
        handle: n.handle
    }
}

function Qe(e, t, n, r) {
    t === void 0 && (t = []), n === void 0 && (n = []), r === void 0 && (r = ``);
    let i = (e, i, a) => {
        let o = {
            relativePath: a === void 0 ? e.path || `` : a,
            caseSensitive: e.caseSensitive === !0,
            childrenIndex: i,
            route: e
        };
        o.relativePath.startsWith(`/`) && (L(o.relativePath.startsWith(r), `Absolute route path "` + o.relativePath + `" nested under path ` + (`"` + r + `" is not valid. An absolute child route path `) + `must start with the combined path of all its parent routes.`), o.relativePath = o.relativePath.slice(r.length));
        let s = wt([r, o.relativePath]),
            c = n.concat(o);
        e.children && e.children.length > 0 && (L(e.index !== !0, `Index routes must not have child routes. Please remove ` + (`all child routes from route path "` + s + `".`)), Qe(e.children, t, c, s)), !(e.path == null && !e.index) && t.push({
            path: s,
            score: ct(s, e.index),
            routesMeta: c
        })
    };
    return e.forEach((e, t) => {
        var n;
        if (e.path === `` || !((n = e.path) != null && n.includes(`?`))) i(e, t);
        else
            for (let n of $e(e.path)) i(e, t, n)
    }), t
}

function $e(e) {
    let t = e.split(`/`);
    if (t.length === 0) return [];
    let [n, ...r] = t, i = n.endsWith(`?`), a = n.replace(/\?$/, ``);
    if (r.length === 0) return i ? [a, ``] : [a];
    let o = $e(r.join(`/`)),
        s = [];
    return s.push(...o.map(e => e === `` ? a : [a, e].join(`/`))), i && s.push(...o), s.map(t => e.startsWith(`/`) && t === `` ? `/` : t)
}

function et(e) {
    e.sort((e, t) => e.score === t.score ? lt(e.routesMeta.map(e => e.childrenIndex), t.routesMeta.map(e => e.childrenIndex)) : t.score - e.score)
}
var tt = /^:[\w-]+$/,
    nt = 3,
    rt = 2,
    it = 1,
    at = 10,
    ot = -2,
    st = e => e === `*`;

function ct(e, t) {
    let n = e.split(`/`),
        r = n.length;
    return n.some(st) && (r += ot), t && (r += rt), n.filter(e => !st(e)).reduce((e, t) => e + (tt.test(t) ? nt : t === `` ? it : at), r)
}

function lt(e, t) {
    return e.length === t.length && e.slice(0, -1).every((e, n) => e === t[n]) ? e[e.length - 1] - t[t.length - 1] : 0
}

function ut(e, t, n) {
    n === void 0 && (n = !1);
    let {
        routesMeta: r
    } = e, i = {}, a = `/`, o = [];
    for (let e = 0; e < r.length; ++e) {
        let s = r[e],
            c = e === r.length - 1,
            l = a === `/` ? t : t.slice(a.length) || `/`,
            u = dt({
                path: s.relativePath,
                caseSensitive: s.caseSensitive,
                end: c
            }, l),
            d = s.route;
        if (!u && c && n && !r[r.length - 1].route.index && (u = dt({
                path: s.relativePath,
                caseSensitive: s.caseSensitive,
                end: !1
            }, l)), !u) return null;
        Object.assign(i, u.params), o.push({
            params: i,
            pathname: wt([a, u.pathname]),
            pathnameBase: Tt(wt([a, u.pathnameBase])),
            route: d
        }), u.pathnameBase !== `/` && (a = wt([a, u.pathnameBase]))
    }
    return o
}

function dt(e, t) {
    typeof e == `string` && (e = {
        path: e,
        caseSensitive: !1,
        end: !0
    });
    let [n, r] = ft(e.path, e.caseSensitive, e.end), i = t.match(n);
    if (!i) return null;
    let a = i[0],
        o = a.replace(/(.)\/+$/, `$1`),
        s = i.slice(1);
    return {
        params: r.reduce((e, t, n) => {
            let {
                paramName: r,
                isOptional: i
            } = t;
            if (r === `*`) {
                let e = s[n] || ``;
                o = a.slice(0, a.length - e.length).replace(/(.)\/+$/, `$1`)
            }
            let c = s[n];
            return i && !c ? e[r] = void 0 : e[r] = (c || ``).replace(/%2F/g, `/`), e
        }, {}),
        pathname: a,
        pathnameBase: o,
        pattern: e
    }
}

function ft(e, t, n) {
    t === void 0 && (t = !1), n === void 0 && (n = !0), ze(e === `*` || !e.endsWith(`*`) || e.endsWith(`/*`), `Route path "` + e + `" will be treated as if it were ` + (`"` + e.replace(/\*$/, `/*`) + '" because the `*` character must ') + "always follow a `/` in the pattern. To get rid of this warning, " + (`please change the route path to "` + e.replace(/\*$/, `/*`) + `".`));
    let r = [],
        i = `^` + e.replace(/\/*\*?$/, ``).replace(/^\/*/, `/`).replace(/[\\.*+^${}|()[\]]/g, `\\$&`).replace(/\/:([\w-]+)(\?)?/g, (e, t, n) => (r.push({
            paramName: t,
            isOptional: n != null
        }), n ? `/?([^\\/]+)?` : `/([^\\/]+)`));
    return e.endsWith(`*`) ? (r.push({
        paramName: `*`
    }), i += e === `*` || e === `/*` ? `(.*)$` : `(?:\\/(.+)|\\/*)$`) : n ? i += `\\/*$` : e !== `` && e !== `/` && (i += `(?:(?=\\/|$))`), [new RegExp(i, t ? void 0 : `i`), r]
}

function pt(e) {
    try {
        return e.split(`/`).map(e => decodeURIComponent(e).replace(/\//g, `%2F`)).join(`/`)
    } catch (t) {
        return ze(!1, `The URL path "` + e + `" could not be decoded because it is is a malformed URL segment. This is probably due to a bad percent ` + (`encoding (` + t + `).`)), e
    }
}

function mt(e, t) {
    if (t === `/`) return e;
    if (!e.toLowerCase().startsWith(t.toLowerCase())) return null;
    let n = t.endsWith(`/`) ? t.length - 1 : t.length,
        r = e.charAt(n);
    return r && r !== `/` ? null : e.slice(n) || `/`
}
var ht = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,
    gt = e => ht.test(e);

function _t(e, t) {
    t === void 0 && (t = `/`);
    let {
        pathname: n,
        search: r = ``,
        hash: i = ``
    } = typeof e == `string` ? We(e) : e, a;
    if (n)
        if (gt(n)) a = n;
        else {
            if (n.includes(`//`)) {
                let e = n;
                n = Ct(n), ze(!1, `Pathnames cannot have embedded double slashes - normalizing ` + (e + ` -> ` + n))
            }
            a = n.startsWith(`/`) ? vt(n.substring(1), `/`) : vt(n, t)
        }
    else a = t;
    return {
        pathname: a,
        search: Et(r),
        hash: Dt(i)
    }
}

function vt(e, t) {
    let n = t.replace(/\/+$/, ``).split(`/`);
    return e.split(`/`).forEach(e => {
        e === `..` ? n.length > 1 && n.pop() : e !== `.` && n.push(e)
    }), n.length > 1 ? n.join(`/`) : `/`
}

function yt(e, t, n, r) {
    return `Cannot include a '` + e + `' character in a manually specified ` + ("`to." + t + "` field [" + JSON.stringify(r) + `].  Please separate it out to the `) + ("`to." + n + "` field. Alternatively you may provide the full path as ") + `a string in <Link to="..."> and the router will parse it for you.`
}

function bt(e) {
    return e.filter((e, t) => t === 0 || e.route.path && e.route.path.length > 0)
}

function xt(e, t) {
    let n = bt(e);
    return t ? n.map((e, t) => t === n.length - 1 ? e.pathname : e.pathnameBase) : n.map(e => e.pathnameBase)
}

function St(e, t, n, r) {
    r === void 0 && (r = !1);
    let i;
    typeof e == `string` ? i = We(e) : (i = Fe({}, e), L(!i.pathname || !i.pathname.includes(`?`), yt(`?`, `pathname`, `search`, i)), L(!i.pathname || !i.pathname.includes(`#`), yt(`#`, `pathname`, `hash`, i)), L(!i.search || !i.search.includes(`#`), yt(`#`, `search`, `hash`, i)));
    let a = e === `` || i.pathname === ``,
        o = a ? `/` : i.pathname,
        s;
    if (o == null) s = n;
    else {
        let e = t.length - 1;
        if (!r && o.startsWith(`..`)) {
            let t = o.split(`/`);
            for (; t[0] === `..`;) t.shift(), --e;
            i.pathname = t.join(`/`)
        }
        s = e >= 0 ? t[e] : `/`
    }
    let c = _t(i, s),
        l = o && o !== `/` && o.endsWith(`/`),
        u = (a || o === `.`) && n.endsWith(`/`);
    return !c.pathname.endsWith(`/`) && (l || u) && (c.pathname += `/`), c
}
var Ct = e => e.replace(/\/\/+/g, `/`),
    wt = e => Ct(e.join(`/`)),
    Tt = e => e.replace(/\/+$/, ``).replace(/^\/*/, `/`),
    Et = e => !e || e === `?` ? `` : e.startsWith(`?`) ? e : `?` + e,
    Dt = e => !e || e === `#` ? `` : e.startsWith(`#`) ? e : `#` + e,
    Ot = class {
        constructor(e, t, n, r) {
            r === void 0 && (r = !1), this.status = e, this.statusText = t || ``, this.internal = r, n instanceof Error ? (this.data = n.toString(), this.error = n) : this.data = n
        }
    };

function kt(e) {
    return e != null && typeof e.status == `number` && typeof e.statusText == `string` && typeof e.internal == `boolean` && `data` in e
}
var At = [`post`, `put`, `patch`, `delete`],
    jt = new Set(At),
    Mt = [`get`, ...At],
    Nt = new Set(Mt),
    Pt = new Set([301, 302, 303, 307, 308]),
    Ft = new Set([307, 308]),
    It = {
        state: `idle`,
        location: void 0,
        formMethod: void 0,
        formAction: void 0,
        formEncType: void 0,
        formData: void 0,
        json: void 0,
        text: void 0
    },
    Lt = {
        state: `idle`,
        data: void 0,
        formMethod: void 0,
        formAction: void 0,
        formEncType: void 0,
        formData: void 0,
        json: void 0,
        text: void 0
    },
    Rt = {
        state: `unblocked`,
        proceed: void 0,
        reset: void 0,
        location: void 0
    },
    zt = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,
    Bt = e => ({
        hasErrorBoundary: !!e.hasErrorBoundary
    }),
    Vt = `remix-router-transitions`;

function Ht(e) {
    let t = e.window ? e.window : typeof window < `u` ? window : void 0,
        n = t !== void 0 && t.document !== void 0 && t.document.createElement !== void 0,
        r = !n;
    L(e.routes.length > 0, `You must provide a non-empty routes array to createRouter`);
    let i;
    if (e.mapRouteProperties) i = e.mapRouteProperties;
    else if (e.detectErrorBoundary) {
        let t = e.detectErrorBoundary;
        i = e => ({
            hasErrorBoundary: t(e)
        })
    } else i = Bt;
    let a = {},
        o = Je(e.routes, i, void 0, a),
        s, c = e.basename || `/`,
        l = e.dataStrategy || en,
        u = e.patchRoutesOnNavigation,
        d = Fe({
            v7_fetcherPersist: !1,
            v7_normalizeFormMethod: !1,
            v7_partialHydration: !1,
            v7_prependBasename: !1,
            v7_relativeSplatPath: !1,
            v7_skipActionErrorRevalidation: !1
        }, e.future),
        f = null,
        p = new Set,
        m = null,
        h = null,
        g = null,
        _ = e.hydrationData != null,
        v = Ye(o, e.history.location, c),
        y = !1,
        b = null;
    if (v == null && !u) {
        let t = gn(404, {
                pathname: e.history.location.pathname
            }),
            {
                matches: n,
                route: r
            } = hn(o);
        v = n, b = {
            [r.id]: t
        }
    }
    v && !e.hydrationData && et(v, o, e.history.location.pathname).active && (v = null);
    let x;
    if (!v) {
        if (x = !1, v = [], d.v7_partialHydration) {
            let t = et(null, o, e.history.location.pathname);
            t.active && t.matches && (y = !0, v = t.matches)
        }
    } else if (v.some(e => e.route.lazy)) x = !1;
    else if (!v.some(e => e.route.loader)) x = !0;
    else if (d.v7_partialHydration) {
        let t = e.hydrationData ? e.hydrationData.loaderData : null,
            n = e.hydrationData ? e.hydrationData.errors : null;
        if (n) {
            let e = v.findIndex(e => n[e.route.id] !== void 0);
            x = v.slice(0, e + 1).every(e => !qt(e.route, t, n))
        } else x = v.every(e => !qt(e.route, t, n))
    } else x = e.hydrationData != null;
    let S, C = {
            historyAction: e.history.action,
            location: e.history.location,
            matches: v,
            initialized: x,
            navigation: It,
            restoreScrollPosition: e.hydrationData == null && null,
            preventScrollReset: !1,
            revalidation: `idle`,
            loaderData: e.hydrationData && e.hydrationData.loaderData || {},
            actionData: e.hydrationData && e.hydrationData.actionData || null,
            errors: e.hydrationData && e.hydrationData.errors || b,
            fetchers: new Map,
            blockers: new Map
        },
        w = Ie.Pop,
        T = !1,
        E, D = !1,
        O = new Map,
        k = null,
        A = !1,
        ee = !1,
        te = [],
        j = new Set,
        M = new Map,
        ne = 0,
        re = -1,
        N = new Map,
        P = new Set,
        ie = new Map,
        ae = new Map,
        F = new Set,
        oe = new Map,
        se = new Map,
        ce;

    function I() {
        if (f = e.history.listen(t => {
                let {
                    action: n,
                    location: r,
                    delta: i
                } = t;
                if (ce) {
                    ce(), ce = void 0;
                    return
                }
                ze(se.size === 0 || i != null, "You are trying to use a blocker on a POP navigation to a location that was not created by @remix-run/router. This will fail silently in production. This can happen if you are navigating outside the router via `window.history.pushState`/`window.location.hash` instead of using router navigation APIs.  This can also happen if you are using createHashRouter and the user manually changes the URL.");
                let a = Ue({
                    currentLocation: C.location,
                    nextLocation: r,
                    historyAction: n
                });
                if (a && i != null) {
                    let t = new Promise(e => {
                        ce = e
                    });
                    e.history.go(i * -1), Ve(a, {
                        state: `blocked`,
                        location: r,
                        proceed() {
                            Ve(a, {
                                state: `proceeding`,
                                proceed: void 0,
                                reset: void 0,
                                location: r
                            }), t.then(() => e.history.go(i))
                        },
                        reset() {
                            let e = new Map(C.blockers);
                            e.set(a, Rt), de({
                                blockers: e
                            })
                        }
                    });
                    return
                }
                return he(n, r)
            }), n) {
            Bn(t, O);
            let e = () => Vn(t, O);
            t.addEventListener(`pagehide`, e), k = () => t.removeEventListener(`pagehide`, e)
        }
        return C.initialized || he(Ie.Pop, C.location, {
            initialHydration: !0
        }), S
    }

    function le() {
        f && f(), k && k(), p.clear(), E && E.abort(), C.fetchers.forEach((e, t) => Ae(t)), C.blockers.forEach((e, t) => Be(t))
    }

    function ue(e) {
        return p.add(e), () => p.delete(e)
    }

    function de(e, t) {
        t === void 0 && (t = {}), C = Fe({}, C, e);
        let n = [],
            r = [];
        d.v7_fetcherPersist && C.fetchers.forEach((e, t) => {
            e.state === `idle` && (F.has(t) ? r.push(t) : n.push(t))
        }), F.forEach(e => {
            !C.fetchers.has(e) && !M.has(e) && r.push(e)
        }), [...p].forEach(e => e(C, {
            deletedFetchers: r,
            viewTransitionOpts: t.viewTransitionOpts,
            flushSync: t.flushSync === !0
        })), d.v7_fetcherPersist ? (n.forEach(e => C.fetchers.delete(e)), r.forEach(e => Ae(e))) : r.forEach(e => F.delete(e))
    }

    function fe(t, n, r) {
        let {
            flushSync: i
        } = r === void 0 ? {} : r, a = C.actionData != null && C.navigation.formMethod != null && On(C.navigation.formMethod) && C.navigation.state === `loading` && t.state ? ._isRedirect !== !0, c;
        c = n.actionData ? Object.keys(n.actionData).length > 0 ? n.actionData : null : a ? C.actionData : null;
        let l = n.loaderData ? fn(C.loaderData, n.loaderData, n.matches || [], n.errors) : C.loaderData,
            u = C.blockers;
        u.size > 0 && (u = new Map(u), u.forEach((e, t) => u.set(t, Rt)));
        let d = T === !0 || C.navigation.formMethod != null && On(C.navigation.formMethod) && t.state ? ._isRedirect !== !0;
        s && = (o = s, void 0), A || w === Ie.Pop || (w === Ie.Push ? e.history.push(t, t.state) : w === Ie.Replace && e.history.replace(t, t.state));
        let f;
        if (w === Ie.Pop) {
            let e = O.get(C.location.pathname);
            e && e.has(t.pathname) ? f = {
                currentLocation: C.location,
                nextLocation: t
            } : O.has(t.pathname) && (f = {
                currentLocation: t,
                nextLocation: C.location
            })
        } else if (D) {
            let e = O.get(C.location.pathname);
            e ? e.add(t.pathname) : (e = new Set([t.pathname]), O.set(C.location.pathname, e)), f = {
                currentLocation: C.location,
                nextLocation: t
            }
        }
        de(Fe({}, n, {
            actionData: c,
            loaderData: l,
            historyAction: w,
            location: t,
            initialized: !0,
            navigation: It,
            revalidation: `idle`,
            restoreScrollPosition: $e(t, n.matches || C.matches),
            preventScrollReset: d,
            blockers: u
        }), {
            viewTransitionOpts: f,
            flushSync: i === !0
        }), w = Ie.Pop, T = !1, D = !1, A = !1, ee = !1, te = []
    }
    async function pe(t, n) {
        if (typeof t == `number`) {
            e.history.go(t);
            return
        }
        let r = Ut(C.location, C.matches, c, d.v7_prependBasename, t, d.v7_relativeSplatPath, n ? .fromRouteId, n ? .relative),
            {
                path: i,
                submission: a,
                error: o
            } = Wt(d.v7_normalizeFormMethod, !1, r, n),
            s = C.location,
            l = He(C.location, i, n && n.state);
        l = Fe({}, l, e.history.encodeLocation(l));
        let u = n && n.replace != null ? n.replace : void 0,
            f = Ie.Push;
        u === !0 ? f = Ie.Replace : u === !1 || a != null && On(a.formMethod) && a.formAction === C.location.pathname + C.location.search && (f = Ie.Replace);
        let p = n && `preventScrollReset` in n ? n.preventScrollReset === !0 : void 0,
            m = (n && n.flushSync) === !0,
            h = Ue({
                currentLocation: s,
                nextLocation: l,
                historyAction: f
            });
        if (h) {
            Ve(h, {
                state: `blocked`,
                location: l,
                proceed() {
                    Ve(h, {
                        state: `proceeding`,
                        proceed: void 0,
                        reset: void 0,
                        location: l
                    }), pe(t, n)
                },
                reset() {
                    let e = new Map(C.blockers);
                    e.set(h, Rt), de({
                        blockers: e
                    })
                }
            });
            return
        }
        return await he(f, l, {
            submission: a,
            pendingError: o,
            preventScrollReset: p,
            replace: n && n.replace,
            enableViewTransition: n && n.viewTransition,
            flushSync: m
        })
    }

    function me() {
        if (Ee(), de({
                revalidation: `loading`
            }), C.navigation.state !== `submitting`) {
            if (C.navigation.state === `idle`) {
                he(C.historyAction, C.location, {
                    startUninterruptedRevalidation: !0
                });
                return
            }
            he(w || C.historyAction, C.navigation.location, {
                overrideNavigation: C.navigation,
                enableViewTransition: D === !0
            })
        }
    }
    async function he(t, n, r) {
        E && E.abort(), E = null, w = t, A = (r && r.startUninterruptedRevalidation) === !0, Qe(C.location, C.matches), T = (r && r.preventScrollReset) === !0, D = (r && r.enableViewTransition) === !0;
        let i = s || o,
            a = r && r.overrideNavigation,
            l = r != null && r.initialHydration && C.matches && C.matches.length > 0 && !y ? C.matches : Ye(i, n, c),
            u = (r && r.flushSync) === !0;
        if (l && C.initialized && !ee && yn(C.location, n) && !(r && r.submission && On(r.submission.formMethod))) {
            fe(n, {
                matches: l
            }, {
                flushSync: u
            });
            return
        }
        let d = et(l, i, n.pathname);
        if (d.active && d.matches && (l = d.matches), !l) {
            let {
                error: e,
                notFoundMatches: t,
                route: r
            } = We(n.pathname);
            fe(n, {
                matches: t,
                loaderData: {},
                errors: {
                    [r.id]: e
                }
            }, {
                flushSync: u
            });
            return
        }
        E = new AbortController;
        let f = sn(e.history, n, E.signal, r && r.submission),
            p;
        if (r && r.pendingError) p = [mn(l).route.id, {
            type: R.error,
            error: r.pendingError
        }];
        else if (r && r.submission && On(r.submission.formMethod)) {
            let t = await ge(f, n, r.submission, l, d.active, {
                replace: r.replace,
                flushSync: u
            });
            if (t.shortCircuited) return;
            if (t.pendingActionResult) {
                let [e, r] = t.pendingActionResult;
                if (Sn(r) && kt(r.error) && r.error.status === 404) {
                    E = null, fe(n, {
                        matches: t.matches,
                        loaderData: {},
                        errors: {
                            [e]: r.error
                        }
                    });
                    return
                }
            }
            l = t.matches || l, p = t.pendingActionResult, a = Fn(n, r.submission), u = !1, d.active = !1, f = sn(e.history, f.url, f.signal)
        }
        let {
            shortCircuited: m,
            matches: h,
            loaderData: g,
            errors: _
        } = await _e(f, n, l, d.active, a, r && r.submission, r && r.fetcherSubmission, r && r.replace, r && r.initialHydration === !0, u, p);
        m || (E = null, fe(n, Fe({
            matches: h || l
        }, pn(p), {
            loaderData: g,
            errors: _
        })))
    }
    async function ge(t, n, r, i, a, o) {
        if (o === void 0 && (o = {}), Ee(), de({
                navigation: In(n, r)
            }, {
                flushSync: o.flushSync === !0
            }), a) {
            let e = await tt(i, n.pathname, t.signal);
            if (e.type === `aborted`) return {
                shortCircuited: !0
            };
            if (e.type === `error`) {
                let t = mn(e.partialMatches).route.id;
                return {
                    matches: e.partialMatches,
                    pendingActionResult: [t, {
                        type: R.error,
                        error: e.error
                    }]
                }
            } else if (e.matches) i = e.matches;
            else {
                let {
                    notFoundMatches: e,
                    error: t,
                    route: r
                } = We(n.pathname);
                return {
                    matches: e,
                    pendingActionResult: [r.id, {
                        type: R.error,
                        error: t
                    }]
                }
            }
        }
        let s, l = Nn(i, n);
        if (!l.route.action && !l.route.lazy) s = {
            type: R.error,
            error: gn(405, {
                method: t.method,
                pathname: n.pathname,
                routeId: l.route.id
            })
        };
        else if (s = (await we(`action`, C, t, [l], i, null))[l.route.id], t.signal.aborted) return {
            shortCircuited: !0
        };
        if (Cn(s)) {
            let n;
            return n = o && o.replace != null ? o.replace : on(s.response.headers.get(`Location`), new URL(t.url), c, e.history) === C.location.pathname + C.location.search, await Ce(t, s, !0, {
                submission: r,
                replace: n
            }), {
                shortCircuited: !0
            }
        }
        if (xn(s)) throw gn(400, {
            type: `defer-action`
        });
        if (Sn(s)) {
            let e = mn(i, l.route.id);
            return (o && o.replace) !== !0 && (w = Ie.Push), {
                matches: i,
                pendingActionResult: [e.route.id, s]
            }
        }
        return {
            matches: i,
            pendingActionResult: [l.route.id, s]
        }
    }
    async function _e(t, n, r, i, a, l, u, f, p, m, h) {
        let g = a || Fn(n, l),
            _ = l || u || Pn(g),
            v = !A && (!d.v7_partialHydration || !p);
        if (i) {
            if (v) {
                let e = ve(h);
                de(Fe({
                    navigation: g
                }, e === void 0 ? {} : {
                    actionData: e
                }), {
                    flushSync: m
                })
            }
            let e = await tt(r, n.pathname, t.signal);
            if (e.type === `aborted`) return {
                shortCircuited: !0
            };
            if (e.type === `error`) {
                let t = mn(e.partialMatches).route.id;
                return {
                    matches: e.partialMatches,
                    loaderData: {},
                    errors: {
                        [t]: e.error
                    }
                }
            } else if (e.matches) r = e.matches;
            else {
                let {
                    error: e,
                    notFoundMatches: t,
                    route: r
                } = We(n.pathname);
                return {
                    matches: t,
                    loaderData: {},
                    errors: {
                        [r.id]: e
                    }
                }
            }
        }
        let y = s || o,
            [b, x] = Kt(e.history, C, r, _, n, d.v7_partialHydration && p === !0, d.v7_skipActionErrorRevalidation, ee, te, j, F, ie, P, y, c, h);
        if (Ge(e => !(r && r.some(t => t.route.id === e)) || b && b.some(t => t.route.id === e)), re = ++ne, b.length === 0 && x.length === 0) {
            let e = Pe();
            return fe(n, Fe({
                matches: r,
                loaderData: {},
                errors: h && Sn(h[1]) ? {
                    [h[0]]: h[1].error
                } : null
            }, pn(h), e ? {
                fetchers: new Map(C.fetchers)
            } : {}), {
                flushSync: m
            }), {
                shortCircuited: !0
            }
        }
        if (v) {
            let e = {};
            if (!i) {
                e.navigation = g;
                let t = ve(h);
                t !== void 0 && (e.actionData = t)
            }
            x.length > 0 && (e.fetchers = ye(x)), de(e, {
                flushSync: m
            })
        }
        x.forEach(e => {
            Me(e.key), e.controller && M.set(e.key, e.controller)
        });
        let S = () => x.forEach(e => Me(e.key));
        E && E.signal.addEventListener(`abort`, S);
        let {
            loaderResults: w,
            fetcherResults: T
        } = await Te(C, r, b, x, t);
        if (t.signal.aborted) return {
            shortCircuited: !0
        };
        E && E.signal.removeEventListener(`abort`, S), x.forEach(e => M.delete(e.key));
        let D = _n(w);
        if (D) return await Ce(t, D.result, !0, {
            replace: f
        }), {
            shortCircuited: !0
        };
        if (D = _n(T), D) return P.add(D.key), await Ce(t, D.result, !0, {
            replace: f
        }), {
            shortCircuited: !0
        };
        let {
            loaderData: O,
            errors: k
        } = dn(C, r, w, h, x, T, oe);
        oe.forEach((e, t) => {
            e.subscribe(n => {
                (n || e.done) && oe.delete(t)
            })
        }), d.v7_partialHydration && p && C.errors && (k = Fe({}, C.errors, k));
        let N = Pe(),
            ae = Le(re),
            se = N || ae || x.length > 0;
        return Fe({
            matches: r,
            loaderData: O,
            errors: k
        }, se ? {
            fetchers: new Map(C.fetchers)
        } : {})
    }

    function ve(e) {
        if (e && !Sn(e[1])) return {
            [e[0]]: e[1].data
        };
        if (C.actionData) return Object.keys(C.actionData).length === 0 ? null : C.actionData
    }

    function ye(e) {
        return e.forEach(e => {
            let t = C.fetchers.get(e.key),
                n = Ln(void 0, t ? t.data : void 0);
            C.fetchers.set(e.key, n)
        }), new Map(C.fetchers)
    }

    function be(e, t, n, i) {
        if (r) throw Error(`router.fetch() was called during the server render, but it shouldn't be. You are likely calling a useFetcher() method in the body of your component. Try moving it to a useEffect or a callback.`);
        Me(e);
        let a = (i && i.flushSync) === !0,
            l = s || o,
            u = Ut(C.location, C.matches, c, d.v7_prependBasename, n, d.v7_relativeSplatPath, t, i ? .relative),
            f = Ye(l, u, c),
            p = et(f, l, u);
        if (p.active && p.matches && (f = p.matches), !f) {
            Oe(e, t, gn(404, {
                pathname: u
            }), {
                flushSync: a
            });
            return
        }
        let {
            path: m,
            submission: h,
            error: g
        } = Wt(d.v7_normalizeFormMethod, !0, u, i);
        if (g) {
            Oe(e, t, g, {
                flushSync: a
            });
            return
        }
        let _ = Nn(f, m),
            v = (i && i.preventScrollReset) === !0;
        if (h && On(h.formMethod)) {
            xe(e, t, m, _, f, p.active, a, v, h);
            return
        }
        ie.set(e, {
            routeId: t,
            path: m
        }), Se(e, t, m, _, f, p.active, a, v, h)
    }
    async function xe(t, n, r, i, a, l, u, f, p) {
        Ee(), ie.delete(t);

        function m(e) {
            return !e.route.action && !e.route.lazy ? (Oe(t, n, gn(405, {
                method: p.formMethod,
                pathname: r,
                routeId: n
            }), {
                flushSync: u
            }), !0) : !1
        }
        if (!l && m(i)) return;
        De(t, Rn(p, C.fetchers.get(t)), {
            flushSync: u
        });
        let h = new AbortController,
            g = sn(e.history, r, h.signal, p);
        if (l) {
            let e = await tt(a, new URL(g.url).pathname, g.signal, t);
            if (e.type === `aborted`) return;
            if (e.type === `error`) {
                Oe(t, n, e.error, {
                    flushSync: u
                });
                return
            } else if (!e.matches) {
                Oe(t, n, gn(404, {
                    pathname: r
                }), {
                    flushSync: u
                });
                return
            } else if (a = e.matches, i = Nn(a, r), m(i)) return
        }
        M.set(t, h);
        let _ = ne,
            v = (await we(`action`, C, g, [i], a, t))[i.route.id];
        if (g.signal.aborted) {
            M.get(t) === h && M.delete(t);
            return
        }
        if (d.v7_fetcherPersist && F.has(t)) {
            if (Cn(v) || Sn(v)) {
                De(t, zn(void 0));
                return
            }
        } else {
            if (Cn(v))
                if (M.delete(t), re > _) {
                    De(t, zn(void 0));
                    return
                } else return P.add(t), De(t, Ln(p)), Ce(g, v, !1, {
                    fetcherSubmission: p,
                    preventScrollReset: f
                });
            if (Sn(v)) {
                Oe(t, n, v.error);
                return
            }
        }
        if (xn(v)) throw gn(400, {
            type: `defer-action`
        });
        let y = C.navigation.location || C.location,
            b = sn(e.history, y, h.signal),
            x = s || o,
            S = C.navigation.state === `idle` ? C.matches : Ye(x, C.navigation.location, c);
        L(S, `Didn't find any matches after fetcher action`);
        let T = ++ne;
        N.set(t, T);
        let D = Ln(p, v.data);
        C.fetchers.set(t, D);
        let [O, k] = Kt(e.history, C, S, p, y, !1, d.v7_skipActionErrorRevalidation, ee, te, j, F, ie, P, x, c, [i.route.id, v]);
        k.filter(e => e.key !== t).forEach(e => {
            let t = e.key,
                n = C.fetchers.get(t),
                r = Ln(void 0, n ? n.data : void 0);
            C.fetchers.set(t, r), Me(t), e.controller && M.set(t, e.controller)
        }), de({
            fetchers: new Map(C.fetchers)
        });
        let A = () => k.forEach(e => Me(e.key));
        h.signal.addEventListener(`abort`, A);
        let {
            loaderResults: ae,
            fetcherResults: se
        } = await Te(C, S, O, k, b);
        if (h.signal.aborted) return;
        h.signal.removeEventListener(`abort`, A), N.delete(t), M.delete(t), k.forEach(e => M.delete(e.key));
        let ce = _n(ae);
        if (ce) return Ce(b, ce.result, !1, {
            preventScrollReset: f
        });
        if (ce = _n(se), ce) return P.add(ce.key), Ce(b, ce.result, !1, {
            preventScrollReset: f
        });
        let {
            loaderData: I,
            errors: le
        } = dn(C, S, ae, void 0, k, se, oe);
        if (C.fetchers.has(t)) {
            let e = zn(v.data);
            C.fetchers.set(t, e)
        }
        Le(T), C.navigation.state === `loading` && T > re ? (L(w, `Expected pending action`), E && E.abort(), fe(C.navigation.location, {
            matches: S,
            loaderData: I,
            errors: le,
            fetchers: new Map(C.fetchers)
        })) : (de({
            errors: le,
            loaderData: fn(C.loaderData, I, S, le),
            fetchers: new Map(C.fetchers)
        }), ee = !1)
    }
    async function Se(t, n, r, i, a, o, s, c, l) {
        let u = C.fetchers.get(t);
        De(t, Ln(l, u ? u.data : void 0), {
            flushSync: s
        });
        let d = new AbortController,
            f = sn(e.history, r, d.signal);
        if (o) {
            let e = await tt(a, new URL(f.url).pathname, f.signal, t);
            if (e.type === `aborted`) return;
            if (e.type === `error`) {
                Oe(t, n, e.error, {
                    flushSync: s
                });
                return
            } else if (e.matches) a = e.matches, i = Nn(a, r);
            else {
                Oe(t, n, gn(404, {
                    pathname: r
                }), {
                    flushSync: s
                });
                return
            }
        }
        M.set(t, d);
        let p = ne,
            m = (await we(`loader`, C, f, [i], a, t))[i.route.id];
        if (xn(m) && (m = await jn(m, f.signal, !0) || m), M.get(t) === d && M.delete(t), !f.signal.aborted) {
            if (F.has(t)) {
                De(t, zn(void 0));
                return
            }
            if (Cn(m))
                if (re > p) {
                    De(t, zn(void 0));
                    return
                } else {
                    P.add(t), await Ce(f, m, !1, {
                        preventScrollReset: c
                    });
                    return
                }
            if (Sn(m)) {
                Oe(t, n, m.error);
                return
            }
            L(!xn(m), `Unhandled fetcher deferred data`), De(t, zn(m.data))
        }
    }
    async function Ce(r, i, a, o) {
        let {
            submission: s,
            fetcherSubmission: l,
            preventScrollReset: u,
            replace: d
        } = o === void 0 ? {} : o;
        i.response.headers.has(`X-Remix-Revalidate`) && (ee = !0);
        let f = i.response.headers.get(`Location`);
        L(f, `Expected a Location header on the redirect Response`), f = on(f, new URL(r.url), c, e.history);
        let p = He(C.location, f, {
            _isRedirect: !0
        });
        if (n) {
            let n = !1;
            if (i.response.headers.has(`X-Remix-Reload-Document`)) n = !0;
            else if (zt.test(f)) {
                let r = e.history.createURL(f);
                n = r.origin !== t.location.origin || mt(r.pathname, c) == null
            }
            if (n) {
                d ? t.location.replace(f) : t.location.assign(f);
                return
            }
        }
        E = null;
        let m = d === !0 || i.response.headers.has(`X-Remix-Replace`) ? Ie.Replace : Ie.Push,
            {
                formMethod: h,
                formAction: g,
                formEncType: _
            } = C.navigation;
        !s && !l && h && g && _ && (s = Pn(C.navigation));
        let v = s || l;
        Ft.has(i.response.status) && v && On(v.formMethod) ? await he(m, p, {
            submission: Fe({}, v, {
                formAction: f
            }),
            preventScrollReset: u || T,
            enableViewTransition: a ? D : void 0
        }) : await he(m, p, {
            overrideNavigation: Fn(p, s),
            fetcherSubmission: l,
            preventScrollReset: u || T,
            enableViewTransition: a ? D : void 0
        })
    }
    async function we(e, t, n, r, o, s) {
        let u, f = {};
        try {
            u = await tn(l, e, t, n, r, o, s, a, i)
        } catch (e) {
            return r.forEach(t => {
                f[t.route.id] = {
                    type: R.error,
                    error: e
                }
            }), f
        }
        for (let [e, t] of Object.entries(u))
            if (bn(t)) {
                let r = t.result;
                f[e] = {
                    type: R.redirect,
                    response: an(r, n, e, o, c, d.v7_relativeSplatPath)
                }
            } else f[e] = await rn(t);
        return f
    }
    async function Te(t, n, r, i, a) {
        let o = t.matches,
            s = we(`loader`, t, a, r, n, null),
            c = Promise.all(i.map(async n => {
                if (n.matches && n.match && n.controller) {
                    let r = (await we(`loader`, t, sn(e.history, n.path, n.controller.signal), [n.match], n.matches, n.key))[n.match.route.id];
                    return {
                        [n.key]: r
                    }
                } else return Promise.resolve({
                    [n.key]: {
                        type: R.error,
                        error: gn(404, {
                            pathname: n.path
                        })
                    }
                })
            })),
            l = await s,
            u = (await c).reduce((e, t) => Object.assign(e, t), {});
        return await Promise.all([kn(n, l, a.signal, o, t.loaderData), An(n, u, i)]), {
            loaderResults: l,
            fetcherResults: u
        }
    }

    function Ee() {
        ee = !0, te.push(...Ge()), ie.forEach((e, t) => {
            M.has(t) && j.add(t), Me(t)
        })
    }

    function De(e, t, n) {
        n === void 0 && (n = {}), C.fetchers.set(e, t), de({
            fetchers: new Map(C.fetchers)
        }, {
            flushSync: (n && n.flushSync) === !0
        })
    }

    function Oe(e, t, n, r) {
        r === void 0 && (r = {});
        let i = mn(C.matches, t);
        Ae(e), de({
            errors: {
                [i.route.id]: n
            },
            fetchers: new Map(C.fetchers)
        }, {
            flushSync: (r && r.flushSync) === !0
        })
    }

    function ke(e) {
        return ae.set(e, (ae.get(e) || 0) + 1), F.has(e) && F.delete(e), C.fetchers.get(e) || Lt
    }

    function Ae(e) {
        let t = C.fetchers.get(e);
        M.has(e) && !(t && t.state === `loading` && N.has(e)) && Me(e), ie.delete(e), N.delete(e), P.delete(e), d.v7_fetcherPersist && F.delete(e), j.delete(e), C.fetchers.delete(e)
    }

    function je(e) {
        let t = (ae.get(e) || 0) - 1;
        t <= 0 ? (ae.delete(e), F.add(e), d.v7_fetcherPersist || Ae(e)) : ae.set(e, t), de({
            fetchers: new Map(C.fetchers)
        })
    }

    function Me(e) {
        let t = M.get(e);
        t && (t.abort(), M.delete(e))
    }

    function Ne(e) {
        for (let t of e) {
            let e = zn(ke(t).data);
            C.fetchers.set(t, e)
        }
    }

    function Pe() {
        let e = [],
            t = !1;
        for (let n of P) {
            let r = C.fetchers.get(n);
            L(r, `Expected fetcher: ` + n), r.state === `loading` && (P.delete(n), e.push(n), t = !0)
        }
        return Ne(e), t
    }

    function Le(e) {
        let t = [];
        for (let [n, r] of N)
            if (r < e) {
                let e = C.fetchers.get(n);
                L(e, `Expected fetcher: ` + n), e.state === `loading` && (Me(n), N.delete(n), t.push(n))
            }
        return Ne(t), t.length > 0
    }

    function Re(e, t) {
        let n = C.blockers.get(e) || Rt;
        return se.get(e) !== t && se.set(e, t), n
    }

    function Be(e) {
        C.blockers.delete(e), se.delete(e)
    }

    function Ve(e, t) {
        let n = C.blockers.get(e) || Rt;
        L(n.state === `unblocked` && t.state === `blocked` || n.state === `blocked` && t.state === `blocked` || n.state === `blocked` && t.state === `proceeding` || n.state === `blocked` && t.state === `unblocked` || n.state === `proceeding` && t.state === `unblocked`, `Invalid blocker state transition: ` + n.state + ` -> ` + t.state);
        let r = new Map(C.blockers);
        r.set(e, t), de({
            blockers: r
        })
    }

    function Ue(e) {
        let {
            currentLocation: t,
            nextLocation: n,
            historyAction: r
        } = e;
        if (se.size === 0) return;
        se.size > 1 && ze(!1, `A router only supports one blocker at a time`);
        let i = Array.from(se.entries()),
            [a, o] = i[i.length - 1],
            s = C.blockers.get(a);
        if (!(s && s.state === `proceeding`) && o({
                currentLocation: t,
                nextLocation: n,
                historyAction: r
            })) return a
    }

    function We(e) {
        let t = gn(404, {
                pathname: e
            }),
            {
                matches: n,
                route: r
            } = hn(s || o);
        return Ge(), {
            notFoundMatches: n,
            route: r,
            error: t
        }
    }

    function Ge(e) {
        let t = [];
        return oe.forEach((n, r) => {
            (!e || e(r)) && (n.cancel(), t.push(r), oe.delete(r))
        }), t
    }

    function Ke(e, t, n) {
        if (m = e, g = t, h = n || null, !_ && C.navigation === It) {
            _ = !0;
            let e = $e(C.location, C.matches);
            e != null && de({
                restoreScrollPosition: e
            })
        }
        return () => {
            m = null, g = null, h = null
        }
    }

    function qe(e, t) {
        return h && h(e, t.map(e => Ze(e, C.loaderData))) || e.key
    }

    function Qe(e, t) {
        if (m && g) {
            let n = qe(e, t);
            m[n] = g()
        }
    }

    function $e(e, t) {
        if (m) {
            let n = qe(e, t),
                r = m[n];
            if (typeof r == `number`) return r
        }
        return null
    }

    function et(e, t, n) {
        if (u) {
            if (!e) return {
                active: !0,
                matches: Xe(t, n, c, !0) || []
            };
            if (Object.keys(e[0].params).length > 0) return {
                active: !0,
                matches: Xe(t, n, c, !0)
            }
        }
        return {
            active: !1,
            matches: null
        }
    }
    async function tt(e, t, n, r) {
        if (!u) return {
            type: `success`,
            matches: e
        };
        let l = e;
        for (;;) {
            let e = s == null,
                d = s || o,
                f = a;
            try {
                await u({
                    signal: n,
                    path: t,
                    matches: l,
                    fetcherKey: r,
                    patch: (e, t) => {
                        n.aborted || Zt(e, t, d, f, i)
                    }
                })
            } catch (e) {
                return {
                    type: `error`,
                    error: e,
                    partialMatches: l
                }
            } finally {
                e && !n.aborted && (o = [...o])
            }
            if (n.aborted) return {
                type: `aborted`
            };
            let p = Ye(d, t, c);
            if (p) return {
                type: `success`,
                matches: p
            };
            let m = Xe(d, t, c, !0);
            if (!m || l.length === m.length && l.every((e, t) => e.route.id === m[t].route.id)) return {
                type: `success`,
                matches: null
            };
            l = m
        }
    }

    function nt(e) {
        a = {}, s = Je(e, i, void 0, a)
    }

    function rt(e, t) {
        let n = s == null;
        Zt(e, t, s || o, a, i), n && (o = [...o], de({}))
    }
    return S = {
        get basename() {
            return c
        },
        get future() {
            return d
        },
        get state() {
            return C
        },
        get routes() {
            return o
        },
        get window() {
            return t
        },
        initialize: I,
        subscribe: ue,
        enableScrollRestoration: Ke,
        navigate: pe,
        fetch: be,
        revalidate: me,
        createHref: t => e.history.createHref(t),
        encodeLocation: t => e.history.encodeLocation(t),
        getFetcher: ke,
        deleteFetcher: je,
        dispose: le,
        getBlocker: Re,
        deleteBlocker: Be,
        patchRoutes: rt,
        _internalFetchControllers: M,
        _internalActiveDeferreds: oe,
        _internalSetRoutes: nt
    }, S
}

function z(e) {
    return e != null && (`formData` in e && e.formData != null || `body` in e && e.body !== void 0)
}

function Ut(e, t, n, r, i, a, o, s) {
    let c, l;
    if (o) {
        c = [];
        for (let e of t)
            if (c.push(e), e.route.id === o) {
                l = e;
                break
            }
    } else c = t, l = t[t.length - 1];
    let u = St(i || `.`, xt(c, a), mt(e.pathname, n) || e.pathname, s === `path`);
    if (i ? ? (u.search = e.search, u.hash = e.hash), (i == null || i === `` || i === `.`) && l) {
        let e = Mn(u.search);
        if (l.route.index && !e) u.search = u.search ? u.search.replace(/^\?/, `?index&`) : `?index`;
        else if (!l.route.index && e) {
            let e = new URLSearchParams(u.search),
                t = e.getAll(`index`);
            e.delete(`index`), t.filter(e => e).forEach(t => e.append(`index`, t));
            let n = e.toString();
            u.search = n ? `?` + n : ``
        }
    }
    return r && n !== `/` && (u.pathname = u.pathname === `/` ? n : wt([n, u.pathname])), Ue(u)
}

function Wt(e, t, n, r) {
    if (!r || !z(r)) return {
        path: n
    };
    if (r.formMethod && !Dn(r.formMethod)) return {
        path: n,
        error: gn(405, {
            method: r.formMethod
        })
    };
    let i = () => ({
            path: n,
            error: gn(400, {
                type: `invalid-body`
            })
        }),
        a = r.formMethod || `get`,
        o = e ? a.toUpperCase() : a.toLowerCase(),
        s = vn(n);
    if (r.body !== void 0) {
        if (r.formEncType === `text/plain`) {
            if (!On(o)) return i();
            let e = typeof r.body == `string` ? r.body : r.body instanceof FormData || r.body instanceof URLSearchParams ? Array.from(r.body.entries()).reduce((e, t) => {
                let [n, r] = t;
                return `` + e + n + `=` + r + `
`
            }, ``) : String(r.body);
            return {
                path: n,
                submission: {
                    formMethod: o,
                    formAction: s,
                    formEncType: r.formEncType,
                    formData: void 0,
                    json: void 0,
                    text: e
                }
            }
        } else if (r.formEncType === `application/json`) {
            if (!On(o)) return i();
            try {
                let e = typeof r.body == `string` ? JSON.parse(r.body) : r.body;
                return {
                    path: n,
                    submission: {
                        formMethod: o,
                        formAction: s,
                        formEncType: r.formEncType,
                        formData: void 0,
                        json: e,
                        text: void 0
                    }
                }
            } catch {
                return i()
            }
        }
    }
    L(typeof FormData == `function`, `FormData is not available in this environment`);
    let c, l;
    if (r.formData) c = cn(r.formData), l = r.formData;
    else if (r.body instanceof FormData) c = cn(r.body), l = r.body;
    else if (r.body instanceof URLSearchParams) c = r.body, l = ln(c);
    else if (r.body == null) c = new URLSearchParams, l = new FormData;
    else try {
        c = new URLSearchParams(r.body), l = ln(c)
    } catch {
        return i()
    }
    let u = {
        formMethod: o,
        formAction: s,
        formEncType: r && r.formEncType || `application/x-www-form-urlencoded`,
        formData: l,
        json: void 0,
        text: void 0
    };
    if (On(u.formMethod)) return {
        path: n,
        submission: u
    };
    let d = We(n);
    return t && d.search && Mn(d.search) && c.append(`index`, ``), d.search = `?` + c, {
        path: Ue(d),
        submission: u
    }
}

function Gt(e, t, n) {
    n === void 0 && (n = !1);
    let r = e.findIndex(e => e.route.id === t);
    return r >= 0 ? e.slice(0, n ? r + 1 : r) : e
}

function Kt(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
    let g = h ? Sn(h[1]) ? h[1].error : h[1].data : void 0,
        _ = e.createURL(t.location),
        v = e.createURL(i),
        y = n;
    a && t.errors ? y = Gt(n, Object.keys(t.errors)[0], !0) : h && Sn(h[1]) && (y = Gt(n, h[0]));
    let b = h ? h[1].statusCode : void 0,
        x = o && b && b >= 400,
        S = y.filter((e, n) => {
            let {
                route: i
            } = e;
            if (i.lazy) return !0;
            if (i.loader == null) return !1;
            if (a) return qt(i, t.loaderData, t.errors);
            if (Jt(t.loaderData, t.matches[n], e) || c.some(t => t === e.route.id)) return !0;
            let o = t.matches[n],
                l = e;
            return Xt(e, Fe({
                currentUrl: _,
                currentParams: o.params,
                nextUrl: v,
                nextParams: l.params
            }, r, {
                actionResult: g,
                actionStatus: b,
                defaultShouldRevalidate: x ? !1 : s || _.pathname + _.search === v.pathname + v.search || _.search !== v.search || Yt(o, l)
            }))
        }),
        C = [];
    return d.forEach((e, i) => {
        if (a || !n.some(t => t.route.id === e.routeId) || u.has(i)) return;
        let o = Ye(p, e.path, m);
        if (!o) {
            C.push({
                key: i,
                routeId: e.routeId,
                path: e.path,
                matches: null,
                match: null,
                controller: null
            });
            return
        }
        let c = t.fetchers.get(i),
            d = Nn(o, e.path),
            h = !1;
        f.has(i) ? h = !1 : l.has(i) ? (l.delete(i), h = !0) : h = c && c.state !== `idle` && c.data === void 0 ? s : Xt(d, Fe({
            currentUrl: _,
            currentParams: t.matches[t.matches.length - 1].params,
            nextUrl: v,
            nextParams: n[n.length - 1].params
        }, r, {
            actionResult: g,
            actionStatus: b,
            defaultShouldRevalidate: !x && s
        })), h && C.push({
            key: i,
            routeId: e.routeId,
            path: e.path,
            matches: o,
            match: d,
            controller: new AbortController
        })
    }), [S, C]
}

function qt(e, t, n) {
    if (e.lazy) return !0;
    if (!e.loader) return !1;
    let r = t != null && t[e.id] !== void 0,
        i = n != null && n[e.id] !== void 0;
    return !r && i ? !1 : typeof e.loader == `function` && e.loader.hydrate === !0 || !r && !i
}

function Jt(e, t, n) {
    let r = !t || n.route.id !== t.route.id,
        i = e[n.route.id] === void 0;
    return r || i
}

function Yt(e, t) {
    let n = e.route.path;
    return e.pathname !== t.pathname || n != null && n.endsWith(`*`) && e.params[`*`] !== t.params[`*`]
}

function Xt(e, t) {
    if (e.route.shouldRevalidate) {
        let n = e.route.shouldRevalidate(t);
        if (typeof n == `boolean`) return n
    }
    return t.defaultShouldRevalidate
}

function Zt(e, t, n, r, i) {
    let a;
    if (e) {
        let t = r[e];
        L(t, `No route found to patch children into: routeId = ` + e), t.children || = [], a = t.children
    } else a = n;
    let o = Je(t.filter(e => !a.some(t => Qt(e, t))), i, [e || `_`, `patch`, String(a ? .length || `0`)], r);
    a.push(...o)
}

function Qt(e, t) {
    return `id` in e && `id` in t && e.id === t.id ? !0 : e.index === t.index && e.path === t.path && e.caseSensitive === t.caseSensitive ? (!e.children || e.children.length === 0) && (!t.children || t.children.length === 0) || e.children.every((e, n) => t.children ? .some(t => Qt(e, t))) : !1
}
async function $t(e, t, n) {
    if (!e.lazy) return;
    let r = await e.lazy();
    if (!e.lazy) return;
    let i = n[e.id];
    L(i, `No route found in manifest`);
    let a = {};
    for (let e in r) {
        let t = i[e] !== void 0 && e !== `hasErrorBoundary`;
        ze(!t, `Route "` + i.id + `" has a static property "` + e + `" defined but its lazy function is also returning a value for this property. ` + (`The lazy route property "` + e + `" will be ignored.`)), !t && !Ke.has(e) && (a[e] = r[e])
    }
    Object.assign(i, a), Object.assign(i, Fe({}, t(i), {
        lazy: void 0
    }))
}
async function en(e) {
    let {
        matches: t
    } = e, n = t.filter(e => e.shouldLoad);
    return (await Promise.all(n.map(e => e.resolve()))).reduce((e, t, r) => Object.assign(e, {
        [n[r].route.id]: t
    }), {})
}
async function tn(e, t, n, r, i, a, o, s, c, l) {
    let u = a.map(e => e.route.lazy ? $t(e.route, c, s) : void 0),
        d = await e({
            matches: a.map((e, n) => {
                let a = u[n],
                    o = i.some(t => t.route.id === e.route.id);
                return Fe({}, e, {
                    shouldLoad: o,
                    resolve: async n => (n && r.method === `GET` && (e.route.lazy || e.route.loader) && (o = !0), o ? nn(t, r, e, a, n, l) : Promise.resolve({
                        type: R.data,
                        result: void 0
                    }))
                })
            }),
            request: r,
            params: a[0].params,
            fetcherKey: o,
            context: l
        });
    try {
        await Promise.all(u)
    } catch {}
    return d
}
async function nn(e, t, n, r, i, a) {
    let o, s, c = r => {
        let o, c = new Promise((e, t) => o = t);
        s = () => o(), t.signal.addEventListener(`abort`, s);
        let l = i => typeof r == `function` ? r({
                request: t,
                params: n.params,
                context: a
            }, ...i === void 0 ? [] : [i]) : Promise.reject(Error(`You cannot call the handler for a route which defines a boolean ` + (`"` + e + `" [routeId: ` + n.route.id + `]`))),
            u = (async () => {
                try {
                    return {
                        type: `data`,
                        result: await (i ? i(e => l(e)) : l())
                    }
                } catch (e) {
                    return {
                        type: `error`,
                        result: e
                    }
                }
            })();
        return Promise.race([u, c])
    };
    try {
        let i = n.route[e];
        if (r)
            if (i) {
                let e, [t] = await Promise.all([c(i).catch(t => {
                    e = t
                }), r]);
                if (e !== void 0) throw e;
                o = t
            } else if (await r, i = n.route[e], i) o = await c(i);
        else if (e === `action`) {
            let e = new URL(t.url),
                r = e.pathname + e.search;
            throw gn(405, {
                method: t.method,
                pathname: r,
                routeId: n.route.id
            })
        } else return {
            type: R.data,
            result: void 0
        };
        else if (i) o = await c(i);
        else {
            let e = new URL(t.url);
            throw gn(404, {
                pathname: e.pathname + e.search
            })
        }
        L(o.result !== void 0, `You defined ` + (e === `action` ? `an action` : `a loader`) + ` for route ` + (`"` + n.route.id + `" but didn't return anything from your \`` + e + "` ") + "function. Please return a value or `null`.")
    } catch (e) {
        return {
            type: R.error,
            result: e
        }
    } finally {
        s && t.signal.removeEventListener(`abort`, s)
    }
    return o
}
async function rn(e) {
    let {
        result: t,
        type: n
    } = e;
    if (En(t)) {
        let e;
        try {
            let n = t.headers.get(`Content-Type`);
            e = n && /\bapplication\/json\b/.test(n) ? t.body == null ? null : await t.json() : await t.text()
        } catch (e) {
            return {
                type: R.error,
                error: e
            }
        }
        return n === R.error ? {
            type: R.error,
            error: new Ot(t.status, t.statusText, e),
            statusCode: t.status,
            headers: t.headers
        } : {
            type: R.data,
            data: e,
            statusCode: t.status,
            headers: t.headers
        }
    }
    if (n === R.error) {
        if (wn(t)) {
            var r;
            if (t.data instanceof Error) {
                var i;
                return {
                    type: R.error,
                    error: t.data,
                    statusCode: t.init ? .status,
                    headers: (i = t.init) != null && i.headers ? new Headers(t.init.headers) : void 0
                }
            }
            return {
                type: R.error,
                error: new Ot(t.init ? .status || 500, void 0, t.data),
                statusCode: kt(t) ? t.status : void 0,
                headers: (r = t.init) != null && r.headers ? new Headers(t.init.headers) : void 0
            }
        }
        return {
            type: R.error,
            error: t,
            statusCode: kt(t) ? t.status : void 0
        }
    }
    if (Tn(t)) return {
        type: R.deferred,
        deferredData: t,
        statusCode: t.init ? .status,
        headers: t.init ? .headers && new Headers(t.init.headers)
    };
    if (wn(t)) {
        var a;
        return {
            type: R.data,
            data: t.data,
            statusCode: t.init ? .status,
            headers: (a = t.init) != null && a.headers ? new Headers(t.init.headers) : void 0
        }
    }
    return {
        type: R.data,
        data: t
    }
}

function an(e, t, n, r, i, a) {
    let o = e.headers.get(`Location`);
    if (L(o, `Redirects returned/thrown from loaders/actions must have a Location header`), !zt.test(o)) {
        let s = r.slice(0, r.findIndex(e => e.route.id === n) + 1);
        o = Ut(new URL(t.url), s, i, !0, o, a), e.headers.set(`Location`, o)
    }
    return e
}

function on(e, t, n, r) {
    let i = [`about:`, `blob:`, `chrome:`, `chrome-untrusted:`, `content:`, `data:`, `devtools:`, `file:`, `filesystem:`, `javascript:`];
    if (zt.test(e)) {
        let r = e,
            a = r.startsWith(`//`) ? new URL(t.protocol + r) : new URL(r);
        if (i.includes(a.protocol)) throw Error(`Invalid redirect location`);
        let o = mt(a.pathname, n) != null;
        if (a.origin === t.origin && o) return Ct(a.pathname) + a.search + a.hash
    }
    try {
        let t = r.createURL(e);
        if (i.includes(t.protocol)) throw Error(`Invalid redirect location`)
    } catch {}
    return e
}

function sn(e, t, n, r) {
    let i = e.createURL(vn(t)).toString(),
        a = {
            signal: n
        };
    if (r && On(r.formMethod)) {
        let {
            formMethod: e,
            formEncType: t
        } = r;
        a.method = e.toUpperCase(), t === `application/json` ? (a.headers = new Headers({
            "Content-Type": t
        }), a.body = JSON.stringify(r.json)) : t === `text/plain` ? a.body = r.text : t === `application/x-www-form-urlencoded` && r.formData ? a.body = cn(r.formData) : a.body = r.formData
    }
    return new Request(i, a)
}

function cn(e) {
    let t = new URLSearchParams;
    for (let [n, r] of e.entries()) t.append(n, typeof r == `string` ? r : r.name);
    return t
}

function ln(e) {
    let t = new FormData;
    for (let [n, r] of e.entries()) t.append(n, r);
    return t
}

function un(e, t, n, r, i) {
    let a = {},
        o = null,
        s, c = !1,
        l = {},
        u = n && Sn(n[1]) ? n[1].error : void 0;
    return e.forEach(n => {
        if (!(n.route.id in t)) return;
        let d = n.route.id,
            f = t[d];
        if (L(!Cn(f), `Cannot handle redirect results in processLoaderData`), Sn(f)) {
            let t = f.error;
            if (u !== void 0 && (t = u, u = void 0), o || = {}, i) o[d] = t;
            else {
                let n = mn(e, d);
                o[n.route.id] ? ? (o[n.route.id] = t)
            }
            a[d] = void 0, c || (c = !0, s = kt(f.error) ? f.error.status : 500), f.headers && (l[d] = f.headers)
        } else xn(f) ? (r.set(d, f.deferredData), a[d] = f.deferredData.data, f.statusCode != null && f.statusCode !== 200 && !c && (s = f.statusCode), f.headers && (l[d] = f.headers)) : (a[d] = f.data, f.statusCode && f.statusCode !== 200 && !c && (s = f.statusCode), f.headers && (l[d] = f.headers))
    }), u !== void 0 && n && (o = {
        [n[0]]: u
    }, a[n[0]] = void 0), {
        loaderData: a,
        errors: o,
        statusCode: s || 200,
        loaderHeaders: l
    }
}

function dn(e, t, n, r, i, a, o) {
    let {
        loaderData: s,
        errors: c
    } = un(t, n, r, o, !1);
    return i.forEach(t => {
        let {
            key: n,
            match: r,
            controller: i
        } = t, o = a[n];
        if (L(o, `Did not find corresponding fetcher result`), !(i && i.signal.aborted))
            if (Sn(o)) {
                let t = mn(e.matches, r ? .route.id);
                c && c[t.route.id] || (c = Fe({}, c, {
                    [t.route.id]: o.error
                })), e.fetchers.delete(n)
            } else if (Cn(o)) L(!1, `Unhandled fetcher revalidation redirect`);
        else if (xn(o)) L(!1, `Unhandled fetcher deferred data`);
        else {
            let t = zn(o.data);
            e.fetchers.set(n, t)
        }
    }), {
        loaderData: s,
        errors: c
    }
}

function fn(e, t, n, r) {
    let i = Fe({}, t);
    for (let a of n) {
        let n = a.route.id;
        if (t.hasOwnProperty(n) ? t[n] !== void 0 && (i[n] = t[n]) : e[n] !== void 0 && a.route.loader && (i[n] = e[n]), r && r.hasOwnProperty(n)) break
    }
    return i
}

function pn(e) {
    return e ? Sn(e[1]) ? {
        actionData: {}
    } : {
        actionData: {
            [e[0]]: e[1].data
        }
    } : {}
}

function mn(e, t) {
    return (t ? e.slice(0, e.findIndex(e => e.route.id === t) + 1) : [...e]).reverse().find(e => e.route.hasErrorBoundary === !0) || e[0]
}

function hn(e) {
    let t = e.length === 1 ? e[0] : e.find(e => e.index || !e.path || e.path === `/`) || {
        id: `__shim-error-route__`
    };
    return {
        matches: [{
            params: {},
            pathname: ``,
            pathnameBase: ``,
            route: t
        }],
        route: t
    }
}

function gn(e, t) {
    let {
        pathname: n,
        routeId: r,
        method: i,
        type: a,
        message: o
    } = t === void 0 ? {} : t, s = `Unknown Server Error`, c = `Unknown @remix-run/router error`;
    return e === 400 ? (s = `Bad Request`, i && n && r ? c = `You made a ` + i + ` request to "` + n + `" but ` + ('did not provide a `loader` for route "' + r + `", `) + `so there is no way to handle the request.` : a === `defer-action` ? c = `defer() is not supported in actions` : a === `invalid-body` && (c = `Unable to encode submission body`)) : e === 403 ? (s = `Forbidden`, c = `Route "` + r + `" does not match URL "` + n + `"`) : e === 404 ? (s = `Not Found`, c = `No route matches URL "` + n + `"`) : e === 405 && (s = `Method Not Allowed`, i && n && r ? c = `You made a ` + i.toUpperCase() + ` request to "` + n + `" but ` + ('did not provide an `action` for route "' + r + `", `) + `so there is no way to handle the request.` : i && (c = `Invalid request method "` + i.toUpperCase() + `"`)), new Ot(e || 500, s, Error(c), !0)
}

function _n(e) {
    let t = Object.entries(e);
    for (let e = t.length - 1; e >= 0; e--) {
        let [n, r] = t[e];
        if (Cn(r)) return {
            key: n,
            result: r
        }
    }
}

function vn(e) {
    let t = typeof e == `string` ? We(e) : e;
    return Ue(Fe({}, t, {
        hash: ``
    }))
}

function yn(e, t) {
    return e.pathname !== t.pathname || e.search !== t.search ? !1 : e.hash === `` ? t.hash !== `` : e.hash === t.hash || t.hash !== ``
}

function bn(e) {
    return En(e.result) && Pt.has(e.result.status)
}

function xn(e) {
    return e.type === R.deferred
}

function Sn(e) {
    return e.type === R.error
}

function Cn(e) {
    return (e && e.type) === R.redirect
}

function wn(e) {
    return typeof e == `object` && !!e && `type` in e && `data` in e && `init` in e && e.type === `DataWithResponseInit`
}

function Tn(e) {
    let t = e;
    return t && typeof t == `object` && typeof t.data == `object` && typeof t.subscribe == `function` && typeof t.cancel == `function` && typeof t.resolveData == `function`
}

function En(e) {
    return e != null && typeof e.status == `number` && typeof e.statusText == `string` && typeof e.headers == `object` && e.body !== void 0
}

function Dn(e) {
    return Nt.has(e.toLowerCase())
}

function On(e) {
    return jt.has(e.toLowerCase())
}
async function kn(e, t, n, r, i) {
    let a = Object.entries(t);
    for (let o = 0; o < a.length; o++) {
        let [s, c] = a[o], l = e.find(e => e ? .route.id === s);
        if (!l) continue;
        let u = r.find(e => e.route.id === l.route.id),
            d = u != null && !Yt(u, l) && (i && i[l.route.id]) !== void 0;
        xn(c) && d && await jn(c, n, !1).then(e => {
            e && (t[s] = e)
        })
    }
}
async function An(e, t, n) {
    for (let r = 0; r < n.length; r++) {
        let {
            key: i,
            routeId: a,
            controller: o
        } = n[r], s = t[i];
        e.find(e => e ? .route.id === a) && xn(s) && (L(o, `Expected an AbortController for revalidating fetcher deferred result`), await jn(s, o.signal, !0).then(e => {
            e && (t[i] = e)
        }))
    }
}
async function jn(e, t, n) {
    if (n === void 0 && (n = !1), !await e.deferredData.resolveData(t)) {
        if (n) try {
            return {
                type: R.data,
                data: e.deferredData.unwrappedData
            }
        } catch (e) {
            return {
                type: R.error,
                error: e
            }
        }
        return {
            type: R.data,
            data: e.deferredData.data
        }
    }
}

function Mn(e) {
    return new URLSearchParams(e).getAll(`index`).some(e => e === ``)
}

function Nn(e, t) {
    let n = typeof t == `string` ? We(t).search : t.search;
    if (e[e.length - 1].route.index && Mn(n || ``)) return e[e.length - 1];
    let r = bt(e);
    return r[r.length - 1]
}

function Pn(e) {
    let {
        formMethod: t,
        formAction: n,
        formEncType: r,
        text: i,
        formData: a,
        json: o
    } = e;
    if (!(!t || !n || !r)) {
        if (i != null) return {
            formMethod: t,
            formAction: n,
            formEncType: r,
            formData: void 0,
            json: void 0,
            text: i
        };
        if (a != null) return {
            formMethod: t,
            formAction: n,
            formEncType: r,
            formData: a,
            json: void 0,
            text: void 0
        };
        if (o !== void 0) return {
            formMethod: t,
            formAction: n,
            formEncType: r,
            formData: void 0,
            json: o,
            text: void 0
        }
    }
}

function Fn(e, t) {
    return t ? {
        state: `loading`,
        location: e,
        formMethod: t.formMethod,
        formAction: t.formAction,
        formEncType: t.formEncType,
        formData: t.formData,
        json: t.json,
        text: t.text
    } : {
        state: `loading`,
        location: e,
        formMethod: void 0,
        formAction: void 0,
        formEncType: void 0,
        formData: void 0,
        json: void 0,
        text: void 0
    }
}

function In(e, t) {
    return {
        state: `submitting`,
        location: e,
        formMethod: t.formMethod,
        formAction: t.formAction,
        formEncType: t.formEncType,
        formData: t.formData,
        json: t.json,
        text: t.text
    }
}

function Ln(e, t) {
    return e ? {
        state: `loading`,
        formMethod: e.formMethod,
        formAction: e.formAction,
        formEncType: e.formEncType,
        formData: e.formData,
        json: e.json,
        text: e.text,
        data: t
    } : {
        state: `loading`,
        formMethod: void 0,
        formAction: void 0,
        formEncType: void 0,
        formData: void 0,
        json: void 0,
        text: void 0,
        data: t
    }
}

function Rn(e, t) {
    return {
        state: `submitting`,
        formMethod: e.formMethod,
        formAction: e.formAction,
        formEncType: e.formEncType,
        formData: e.formData,
        json: e.json,
        text: e.text,
        data: t ? t.data : void 0
    }
}

function zn(e) {
    return {
        state: `idle`,
        formMethod: void 0,
        formAction: void 0,
        formEncType: void 0,
        formData: void 0,
        json: void 0,
        text: void 0,
        data: e
    }
}

function Bn(e, t) {
    try {
        let n = e.sessionStorage.getItem(Vt);
        if (n) {
            let e = JSON.parse(n);
            for (let [n, r] of Object.entries(e || {})) r && Array.isArray(r) && t.set(n, new Set(r || []))
        }
    } catch {}
}

function Vn(e, t) {
    if (t.size > 0) {
        let n = {};
        for (let [e, r] of t) n[e] = [...r];
        try {
            e.sessionStorage.setItem(Vt, JSON.stringify(n))
        } catch (e) {
            ze(!1, `Failed to save applied view transitions in sessionStorage (` + e + `).`)
        }
    }
}

function Hn() {
    return Hn = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var n = arguments[t];
            for (var r in n)({}).hasOwnProperty.call(n, r) && (e[r] = n[r])
        }
        return e
    }, Hn.apply(null, arguments)
}
var Un = b.createContext(null),
    Wn = b.createContext(null),
    Gn = b.createContext(null),
    Kn = b.createContext(null),
    qn = b.createContext({
        outlet: null,
        matches: [],
        isDataRoute: !1
    }),
    Jn = b.createContext(null);

function Yn(e, t) {
    let {
        relative: n
    } = t === void 0 ? {} : t;
    !Xn() && L(!1);
    let {
        basename: r,
        navigator: i
    } = b.useContext(Gn), {
        hash: a,
        pathname: o,
        search: s
    } = tr(e, {
        relative: n
    }), c = o;
    return r !== `/` && (c = o === `/` ? r : wt([r, o])), i.createHref({
        pathname: c,
        search: s,
        hash: a
    })
}

function Xn() {
    return b.useContext(Kn) != null
}

function Zn() {
    return !Xn() && L(!1), b.useContext(Kn).location
}

function Qn(e) {
    b.useContext(Gn).static || b.useLayoutEffect(e)
}

function $n() {
    let {
        isDataRoute: e
    } = b.useContext(qn);
    return e ? hr() : er()
}

function er() {
    !Xn() && L(!1);
    let e = b.useContext(Un),
        {
            basename: t,
            future: n,
            navigator: r
        } = b.useContext(Gn),
        {
            matches: i
        } = b.useContext(qn),
        {
            pathname: a
        } = Zn(),
        o = JSON.stringify(xt(i, n.v7_relativeSplatPath)),
        s = b.useRef(!1);
    return Qn(() => {
        s.current = !0
    }), b.useCallback(function(n, i) {
        if (i === void 0 && (i = {}), !s.current) return;
        if (typeof n == `number`) {
            r.go(n);
            return
        }
        let c = St(n, JSON.parse(o), a, i.relative === `path`);
        e == null && t !== `/` && (c.pathname = c.pathname === `/` ? t : wt([t, c.pathname])), (i.replace ? r.replace : r.push)(c, i.state, i)
    }, [t, r, o, a, e])
}

function tr(e, t) {
    let {
        relative: n
    } = t === void 0 ? {} : t, {
        future: r
    } = b.useContext(Gn), {
        matches: i
    } = b.useContext(qn), {
        pathname: a
    } = Zn(), o = JSON.stringify(xt(i, r.v7_relativeSplatPath));
    return b.useMemo(() => St(e, JSON.parse(o), a, n === `path`), [e, o, a, n])
}

function nr(e, t, n, r) {
    !Xn() && L(!1);
    let {
        navigator: i
    } = b.useContext(Gn), {
        matches: a
    } = b.useContext(qn), o = a[a.length - 1], s = o ? o.params : {};
    o && o.pathname;
    let c = o ? o.pathnameBase : `/`;
    o && o.route;
    let l = Zn(),
        u;
    if (t) {
        let e = typeof t == `string` ? We(t) : t;
        !(c === `/` || e.pathname ? .startsWith(c)) && L(!1), u = e
    } else u = l;
    let d = u.pathname || `/`,
        f = d;
    if (c !== `/`) {
        let e = c.replace(/^\//, ``).split(`/`);
        f = `/` + d.replace(/^\//, ``).split(`/`).slice(e.length).join(`/`)
    }
    let p = Ye(e, {
            pathname: f
        }),
        m = sr(p && p.map(e => Object.assign({}, e, {
            params: Object.assign({}, s, e.params),
            pathname: wt([c, i.encodeLocation ? i.encodeLocation(e.pathname).pathname : e.pathname]),
            pathnameBase: e.pathnameBase === `/` ? c : wt([c, i.encodeLocation ? i.encodeLocation(e.pathnameBase).pathname : e.pathnameBase])
        })), a, n, r);
    return t && m ? b.createElement(Kn.Provider, {
        value: {
            location: Hn({
                pathname: `/`,
                search: ``,
                hash: ``,
                state: null,
                key: `default`
            }, u),
            navigationType: Ie.Pop
        }
    }, m) : m
}

function rr() {
    let e = mr(),
        t = kt(e) ? e.status + ` ` + e.statusText : e instanceof Error ? e.message : JSON.stringify(e),
        n = e instanceof Error ? e.stack : null;
    return b.createElement(b.Fragment, null, b.createElement(`h2`, null, `Unexpected Application Error!`), b.createElement(`h3`, {
        style: {
            fontStyle: `italic`
        }
    }, t), n ? b.createElement(`pre`, {
        style: {
            padding: `0.5rem`,
            backgroundColor: `rgba(200,200,200, 0.5)`
        }
    }, n) : null, null)
}
var ir = b.createElement(rr, null),
    ar = class extends b.Component {
        constructor(e) {
            super(e), this.state = {
                location: e.location,
                revalidation: e.revalidation,
                error: e.error
            }
        }
        static getDerivedStateFromError(e) {
            return {
                error: e
            }
        }
        static getDerivedStateFromProps(e, t) {
            return t.location !== e.location || t.revalidation !== `idle` && e.revalidation === `idle` ? {
                error: e.error,
                location: e.location,
                revalidation: e.revalidation
            } : {
                error: e.error === void 0 ? t.error : e.error,
                location: t.location,
                revalidation: e.revalidation || t.revalidation
            }
        }
        componentDidCatch(e, t) {
            console.error(`React Router caught the following error during render`, e, t)
        }
        render() {
            return this.state.error === void 0 ? this.props.children : b.createElement(qn.Provider, {
                value: this.props.routeContext
            }, b.createElement(Jn.Provider, {
                value: this.state.error,
                children: this.props.component
            }))
        }
    };

function or(e) {
    let {
        routeContext: t,
        match: n,
        children: r
    } = e, i = b.useContext(Un);
    return i && i.static && i.staticContext && (n.route.errorElement || n.route.ErrorBoundary) && (i.staticContext._deepestRenderedBoundaryId = n.route.id), b.createElement(qn.Provider, {
        value: t
    }, r)
}

function sr(e, t, n, r) {
    if (t === void 0 && (t = []), n === void 0 && (n = null), r === void 0 && (r = null), e == null) {
        var i;
        if (!n) return null;
        if (n.errors) e = n.matches;
        else if ((i = r) != null && i.v7_partialHydration && t.length === 0 && !n.initialized && n.matches.length > 0) e = n.matches;
        else return null
    }
    let a = e,
        o = n ? .errors;
    if (o != null) {
        let e = a.findIndex(e => e.route.id && o ? .[e.route.id] !== void 0);
        !(e >= 0) && L(!1), a = a.slice(0, Math.min(a.length, e + 1))
    }
    let s = !1,
        c = -1;
    if (n && r && r.v7_partialHydration)
        for (let e = 0; e < a.length; e++) {
            let t = a[e];
            if ((t.route.HydrateFallback || t.route.hydrateFallbackElement) && (c = e), t.route.id) {
                let {
                    loaderData: e,
                    errors: r
                } = n, i = t.route.loader && e[t.route.id] === void 0 && (!r || r[t.route.id] === void 0);
                if (t.route.lazy || i) {
                    s = !0, a = c >= 0 ? a.slice(0, c + 1) : [a[0]];
                    break
                }
            }
        }
    return a.reduceRight((e, r, i) => {
        let l, u = !1,
            d = null,
            f = null;
        n && (l = o && r.route.id ? o[r.route.id] : void 0, d = r.route.errorElement || ir, s && (c < 0 && i === 0 ? (_r(`route-fallback`, !1, "No `HydrateFallback` element provided to render during initial hydration"), u = !0, f = null) : c === i && (u = !0, f = r.route.hydrateFallbackElement || null)));
        let p = t.concat(a.slice(0, i + 1)),
            m = () => {
                let t;
                return t = l ? d : u ? f : r.route.Component ? b.createElement(r.route.Component, null) : r.route.element ? r.route.element : e, b.createElement(or, {
                    match: r,
                    routeContext: {
                        outlet: e,
                        matches: p,
                        isDataRoute: n != null
                    },
                    children: t
                })
            };
        return n && (r.route.ErrorBoundary || r.route.errorElement || i === 0) ? b.createElement(ar, {
            location: n.location,
            revalidation: n.revalidation,
            component: d,
            error: l,
            children: m(),
            routeContext: {
                outlet: null,
                matches: p,
                isDataRoute: !0
            }
        }) : m()
    }, null)
}
var cr = function(e) {
        return e.UseBlocker = `useBlocker`, e.UseRevalidator = `useRevalidator`, e.UseNavigateStable = `useNavigate`, e
    }(cr || {}),
    lr = function(e) {
        return e.UseBlocker = `useBlocker`, e.UseLoaderData = `useLoaderData`, e.UseActionData = `useActionData`, e.UseRouteError = `useRouteError`, e.UseNavigation = `useNavigation`, e.UseRouteLoaderData = `useRouteLoaderData`, e.UseMatches = `useMatches`, e.UseRevalidator = `useRevalidator`, e.UseNavigateStable = `useNavigate`, e.UseRouteId = `useRouteId`, e
    }(lr || {});

function ur(e) {
    let t = b.useContext(Un);
    return !t && L(!1), t
}

function dr(e) {
    let t = b.useContext(Wn);
    return !t && L(!1), t
}

function fr(e) {
    let t = b.useContext(qn);
    return !t && L(!1), t
}

function pr(e) {
    let t = fr(e),
        n = t.matches[t.matches.length - 1];
    return !n.route.id && L(!1), n.route.id
}

function mr() {
    let e = b.useContext(Jn),
        t = dr(lr.UseRouteError),
        n = pr(lr.UseRouteError);
    return e === void 0 ? t.errors ? .[n] : e
}

function hr() {
    let {
        router: e
    } = ur(cr.UseNavigateStable), t = pr(lr.UseNavigateStable), n = b.useRef(!1);
    return Qn(() => {
        n.current = !0
    }), b.useCallback(function(r, i) {
        i === void 0 && (i = {}), n.current && (typeof r == `number` ? e.navigate(r) : e.navigate(r, Hn({
            fromRouteId: t
        }, i)))
    }, [e, t])
}
var gr = {};

function _r(e, t, n) {
    !t && !gr[e] && (gr[e] = !0)
}
var vr = (e, t, n) => (`` + t + ("You can use the `" + e + "` future flag to opt-in early. ") + (`For more information, see ` + n + `.`), void 0);

function yr(e, t) {
    e ? .v7_startTransition === void 0 && vr(`v7_startTransition`, "React Router will begin wrapping state updates in `React.startTransition` in v7", `https://reactrouter.com/v6/upgrading/future#v7_starttransition`), e ? .v7_relativeSplatPath === void 0 && (!t || t.v7_relativeSplatPath === void 0) && vr(`v7_relativeSplatPath`, `Relative route resolution within Splat routes is changing in v7`, `https://reactrouter.com/v6/upgrading/future#v7_relativesplatpath`), t && (t.v7_fetcherPersist === void 0 && vr(`v7_fetcherPersist`, `The persistence behavior of fetchers is changing in v7`, `https://reactrouter.com/v6/upgrading/future#v7_fetcherpersist`), t.v7_normalizeFormMethod === void 0 && vr(`v7_normalizeFormMethod`, "Casing of `formMethod` fields is being normalized to uppercase in v7", `https://reactrouter.com/v6/upgrading/future#v7_normalizeformmethod`), t.v7_partialHydration === void 0 && vr(`v7_partialHydration`, "`RouterProvider` hydration behavior is changing in v7", `https://reactrouter.com/v6/upgrading/future#v7_partialhydration`), t.v7_skipActionErrorRevalidation === void 0 && vr(`v7_skipActionErrorRevalidation`, "The revalidation behavior after 4xx/5xx `action` responses is changing in v7", `https://reactrouter.com/v6/upgrading/future#v7_skipactionerrorrevalidation`))
}

function br(e) {
    let {
        basename: t = `/`,
        children: n = null,
        location: r,
        navigationType: i = Ie.Pop,
        navigator: a,
        static: o = !1,
        future: s
    } = e;
    Xn() && L(!1);
    let c = t.replace(/^\/*/, `/`),
        l = b.useMemo(() => ({
            basename: c,
            navigator: a,
            static: o,
            future: Hn({
                v7_relativeSplatPath: !1
            }, s)
        }), [c, s, a, o]);
    typeof r == `string` && (r = We(r));
    let {
        pathname: u = `/`,
        search: d = ``,
        hash: f = ``,
        state: p = null,
        key: m = `default`
    } = r, h = b.useMemo(() => {
        let e = mt(u, c);
        return e == null ? null : {
            location: {
                pathname: e,
                search: d,
                hash: f,
                state: p,
                key: m
            },
            navigationType: i
        }
    }, [c, u, d, f, p, m, i]);
    return h == null ? null : b.createElement(Gn.Provider, {
        value: l
    }, b.createElement(Kn.Provider, {
        children: n,
        value: h
    }))
}
var xr = function(e) {
    return e[e.pending = 0] = `pending`, e[e.success = 1] = `success`, e[e.error = 2] = `error`, e
}(xr || {});
new Promise(() => {}), b.Component;

function Sr(e) {
    let t = {
        hasErrorBoundary: e.ErrorBoundary != null || e.errorElement != null
    };
    return e.Component && Object.assign(t, {
        element: b.createElement(e.Component),
        Component: void 0
    }), e.HydrateFallback && Object.assign(t, {
        hydrateFallbackElement: b.createElement(e.HydrateFallback),
        HydrateFallback: void 0
    }), e.ErrorBoundary && Object.assign(t, {
        errorElement: b.createElement(e.ErrorBoundary),
        ErrorBoundary: void 0
    }), t
}

function Cr() {
    return Cr = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var n = arguments[t];
            for (var r in n)({}).hasOwnProperty.call(n, r) && (e[r] = n[r])
        }
        return e
    }, Cr.apply(null, arguments)
}

function wr(e, t) {
    if (e == null) return {};
    var n = {};
    for (var r in e)
        if ({}.hasOwnProperty.call(e, r)) {
            if (t.indexOf(r) !== -1) continue;
            n[r] = e[r]
        }
    return n
}

function Tr(e) {
    return !!(e.metaKey || e.altKey || e.ctrlKey || e.shiftKey)
}

function Er(e, t) {
    return e.button === 0 && (!t || t === `_self`) && !Tr(e)
}
var Dr = [`onClick`, `relative`, `reloadDocument`, `replace`, `state`, `target`, `to`, `preventScrollReset`, `viewTransition`],
    Or = [`aria-current`, `caseSensitive`, `className`, `end`, `style`, `to`, `viewTransition`, `children`],
    kr = `6`;
try {
    window.__reactRouterVersion = kr
} catch {}

function Ar(e, t) {
    return Ht({
        basename: t ? .basename,
        future: Cr({}, t ? .future, {
            v7_prependBasename: !0
        }),
        history: Re({
            window: t ? .window
        }),
        hydrationData: t ? .hydrationData || jr(),
        routes: e,
        mapRouteProperties: Sr,
        dataStrategy: t ? .dataStrategy,
        patchRoutesOnNavigation: t ? .patchRoutesOnNavigation,
        window: t ? .window
    }).initialize()
}

function jr() {
    let e = window ? .__staticRouterHydrationData;
    return e && e.errors && (e = Cr({}, e, {
        errors: Mr(e.errors)
    })), e
}

function Mr(e) {
    if (!e) return null;
    let t = Object.entries(e),
        n = {};
    for (let [e, r] of t)
        if (r && r.__type === `RouteErrorResponse`) n[e] = new Ot(r.status, r.statusText, r.data, r.internal === !0);
        else if (r && r.__type === `Error`) {
        if (r.__subType) {
            let t = window[r.__subType];
            if (typeof t == `function`) try {
                let i = new t(r.message);
                i.stack = ``, n[e] = i
            } catch {}
        }
        if (n[e] == null) {
            let t = Error(r.message);
            t.stack = ``, n[e] = t
        }
    } else n[e] = r;
    return n
}
var Nr = b.createContext({
        isTransitioning: !1
    }),
    Pr = b.createContext(new Map),
    Fr = b.startTransition,
    Ir = Pe.flushSync;

function Lr(e) {
    Fr ? Fr(e) : e()
}

function Rr(e) {
    Ir ? Ir(e) : e()
}
var zr = class {
    constructor() {
        this.status = `pending`, this.promise = new Promise((e, t) => {
            this.resolve = t => {
                this.status === `pending` && (this.status = `resolved`, e(t))
            }, this.reject = e => {
                this.status === `pending` && (this.status = `rejected`, t(e))
            }
        })
    }
};

function Br(e) {
    let {
        fallbackElement: t,
        router: n,
        future: r
    } = e, [i, a] = b.useState(n.state), [o, s] = b.useState(), [c, l] = b.useState({
        isTransitioning: !1
    }), [u, d] = b.useState(), [f, p] = b.useState(), [m, h] = b.useState(), g = b.useRef(new Map), {
        v7_startTransition: _
    } = r || {}, v = b.useCallback(e => {
        _ ? Lr(e) : e()
    }, [_]), y = b.useCallback((e, t) => {
        let {
            deletedFetchers: r,
            flushSync: i,
            viewTransitionOpts: o
        } = t;
        e.fetchers.forEach((e, t) => {
            e.data !== void 0 && g.current.set(t, e.data)
        }), r.forEach(e => g.current.delete(e));
        let c = n.window == null || n.window.document == null || typeof n.window.document.startViewTransition != `function`;
        if (!o || c) {
            i ? Rr(() => a(e)) : v(() => a(e));
            return
        }
        if (i) {
            Rr(() => {
                f && (u && u.resolve(), f.skipTransition()), l({
                    isTransitioning: !0,
                    flushSync: !0,
                    currentLocation: o.currentLocation,
                    nextLocation: o.nextLocation
                })
            });
            let t = n.window.document.startViewTransition(() => {
                Rr(() => a(e))
            });
            t.finished.finally(() => {
                Rr(() => {
                    d(void 0), p(void 0), s(void 0), l({
                        isTransitioning: !1
                    })
                })
            }), Rr(() => p(t));
            return
        }
        f ? (u && u.resolve(), f.skipTransition(), h({
            state: e,
            currentLocation: o.currentLocation,
            nextLocation: o.nextLocation
        })) : (s(e), l({
            isTransitioning: !0,
            flushSync: !1,
            currentLocation: o.currentLocation,
            nextLocation: o.nextLocation
        }))
    }, [n.window, f, u, g, v]);
    b.useLayoutEffect(() => n.subscribe(y), [n, y]), b.useEffect(() => {
        c.isTransitioning && !c.flushSync && d(new zr)
    }, [c]), b.useEffect(() => {
        if (u && o && n.window) {
            let e = o,
                t = u.promise,
                r = n.window.document.startViewTransition(async () => {
                    v(() => a(e)), await t
                });
            r.finished.finally(() => {
                d(void 0), p(void 0), s(void 0), l({
                    isTransitioning: !1
                })
            }), p(r)
        }
    }, [v, o, u, n.window]), b.useEffect(() => {
        u && o && i.location.key === o.location.key && u.resolve()
    }, [u, f, i.location, o]), b.useEffect(() => {
        !c.isTransitioning && m && (s(m.state), l({
            isTransitioning: !0,
            flushSync: !1,
            currentLocation: m.currentLocation,
            nextLocation: m.nextLocation
        }), h(void 0))
    }, [c.isTransitioning, m]), b.useEffect(() => {}, []);
    let x = b.useMemo(() => ({
            createHref: n.createHref,
            encodeLocation: n.encodeLocation,
            go: e => n.navigate(e),
            push: (e, t, r) => n.navigate(e, {
                state: t,
                preventScrollReset: r ? .preventScrollReset
            }),
            replace: (e, t, r) => n.navigate(e, {
                replace: !0,
                state: t,
                preventScrollReset: r ? .preventScrollReset
            })
        }), [n]),
        S = n.basename || `/`,
        C = b.useMemo(() => ({
            router: n,
            navigator: x,
            static: !1,
            basename: S
        }), [n, x, S]),
        w = b.useMemo(() => ({
            v7_relativeSplatPath: n.future.v7_relativeSplatPath
        }), [n.future.v7_relativeSplatPath]);
    return b.useEffect(() => yr(r, n.future), [r, n.future]), b.createElement(b.Fragment, null, b.createElement(Un.Provider, {
        value: C
    }, b.createElement(Wn.Provider, {
        value: i
    }, b.createElement(Pr.Provider, {
        value: g.current
    }, b.createElement(Nr.Provider, {
        value: c
    }, b.createElement(br, {
        basename: S,
        location: i.location,
        navigationType: i.historyAction,
        navigator: x,
        future: w
    }, i.initialized || n.future.v7_partialHydration ? b.createElement(Vr, {
        routes: n.routes,
        future: n.future,
        state: i
    }) : t))))), null)
}
var Vr = b.memo(Hr);

function Hr(e) {
    let {
        routes: t,
        future: n,
        state: r
    } = e;
    return nr(t, void 0, r, n)
}
var Ur = typeof window < `u` && window.document !== void 0 && window.document.createElement !== void 0,
    Wr = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,
    Gr = b.forwardRef(function(e, t) {
        let {
            onClick: n,
            relative: r,
            reloadDocument: i,
            replace: a,
            state: o,
            target: s,
            to: c,
            preventScrollReset: l,
            viewTransition: u
        } = e, d = wr(e, Dr), {
            basename: f
        } = b.useContext(Gn), p, m = !1;
        if (typeof c == `string` && Wr.test(c) && (p = c, Ur)) try {
            let e = new URL(window.location.href),
                t = c.startsWith(`//`) ? new URL(e.protocol + c) : new URL(c),
                n = mt(t.pathname, f);
            t.origin === e.origin && n != null ? c = n + t.search + t.hash : m = !0
        } catch {}
        let h = Yn(c, {
                relative: r
            }),
            g = Xr(c, {
                replace: a,
                state: o,
                target: s,
                preventScrollReset: l,
                relative: r,
                viewTransition: u
            });

        function _(e) {
            n && n(e), e.defaultPrevented || g(e)
        }
        return b.createElement(`a`, Cr({}, d, {
            href: p || h,
            onClick: m || i ? n : _,
            ref: t,
            target: s
        }))
    }),
    Kr = b.forwardRef(function(e, t) {
        let {
            "aria-current": n = `page`,
            caseSensitive: r = !1,
            className: i = ``,
            end: a = !1,
            style: o,
            to: s,
            viewTransition: c,
            children: l
        } = e, u = wr(e, Or), d = tr(s, {
            relative: u.relative
        }), f = Zn(), p = b.useContext(Wn), {
            navigator: m,
            basename: h
        } = b.useContext(Gn), g = p != null && Zr(d) && c === !0, _ = m.encodeLocation ? m.encodeLocation(d).pathname : d.pathname, v = f.pathname, y = p && p.navigation && p.navigation.location ? p.navigation.location.pathname : null;
        r || (v = v.toLowerCase(), y = y ? y.toLowerCase() : null, _ = _.toLowerCase()), y && h && (y = mt(y, h) || y);
        let x = _ !== `/` && _.endsWith(`/`) ? _.length - 1 : _.length,
            S = v === _ || !a && v.startsWith(_) && v.charAt(x) === `/`,
            C = y != null && (y === _ || !a && y.startsWith(_) && y.charAt(_.length) === `/`),
            w = {
                isActive: S,
                isPending: C,
                isTransitioning: g
            },
            T = S ? n : void 0,
            E;
        E = typeof i == `function` ? i(w) : [i, S ? `active` : null, C ? `pending` : null, g ? `transitioning` : null].filter(Boolean).join(` `);
        let D = typeof o == `function` ? o(w) : o;
        return b.createElement(Gr, Cr({}, u, {
            "aria-current": T,
            className: E,
            ref: t,
            style: D,
            to: s,
            viewTransition: c
        }), typeof l == `function` ? l(w) : l)
    }),
    qr;
(function(e) {
    e.UseScrollRestoration = `useScrollRestoration`, e.UseSubmit = `useSubmit`, e.UseSubmitFetcher = `useSubmitFetcher`, e.UseFetcher = `useFetcher`, e.useViewTransitionState = `useViewTransitionState`
})(qr || = {});
var Jr;
(function(e) {
    e.UseFetcher = `useFetcher`, e.UseFetchers = `useFetchers`, e.UseScrollRestoration = `useScrollRestoration`
})(Jr || = {});

function Yr(e) {
    let t = b.useContext(Un);
    return !t && L(!1), t
}

function Xr(e, t) {
    let {
        target: n,
        replace: r,
        state: i,
        preventScrollReset: a,
        relative: o,
        viewTransition: s
    } = t === void 0 ? {} : t, c = $n(), l = Zn(), u = tr(e, {
        relative: o
    });
    return b.useCallback(t => {
        if (Er(t, n)) {
            t.preventDefault();
            let n = r === void 0 ? Ue(l) === Ue(u) : r;
            c(e, {
                replace: n,
                state: i,
                preventScrollReset: a,
                relative: o,
                viewTransition: s
            })
        }
    }, [l, c, u, r, i, n, e, a, o, s])
}

function Zr(e, t) {
    t === void 0 && (t = {});
    let n = b.useContext(Nr);
    n ? ? L(!1);
    let {
        basename: r
    } = Yr(qr.useViewTransitionState), i = tr(e, {
        relative: t.relative
    });
    if (!n.isTransitioning) return !1;
    let a = mt(n.currentLocation.pathname, r) || n.currentLocation.pathname,
        o = mt(n.nextLocation.pathname, r) || n.nextLocation.pathname;
    return dt(i.pathname, o) != null || dt(i.pathname, a) != null
}
var Qr = `modulepreload`,
    $r = function(e) {
        return `/` + e
    },
    ei = {},
    ti = function(e, t, n) {
        let r = Promise.resolve();
        if (t && t.length > 0) {
            let e = document.getElementsByTagName(`link`),
                i = document.querySelector(`meta[property=csp-nonce]`),
                a = i ? .nonce || i ? .getAttribute(`nonce`);

            function o(e) {
                return Promise.all(e.map(e => Promise.resolve(e).then(e => ({
                    status: `fulfilled`,
                    value: e
                }), e => ({
                    status: `rejected`,
                    reason: e
                }))))
            }

            function s(e) {
                return import.meta.resolve ?
                    import.meta.resolve(e) : new URL(e,
                        import.meta.url).href
            }
            r = o(t.map(t => {
                if (t = $r(t, n), t = s(t), t in ei) return;
                ei[t] = !0;
                let r = t.endsWith(`.css`);
                for (let n = e.length - 1; n >= 0; n--) {
                    let i = e[n];
                    if (i.href === t && (!r || i.rel === `stylesheet`)) return
                }
                let i = document.createElement(`link`);
                if (i.rel = r ? `stylesheet` : Qr, r || (i.as = `script`), i.crossOrigin = ``, i.href = t, a && i.setAttribute(`nonce`, a), document.head.appendChild(i), r) return new Promise((e, n) => {
                    i.addEventListener(`load`, e), i.addEventListener(`error`, () => n(Error(`Unable to preload CSS for ${t}`)))
                })
            }))
        }

        function i(e) {
            let t = new Event(`vite:preloadError`, {
                cancelable: !0
            });
            if (t.payload = e, window.dispatchEvent(t), !t.defaultPrevented) throw e
        }
        return r.then(t => {
            for (let e of t || []) e.status === `rejected` && i(e.reason);
            return e().catch(i)
        })
    },
    ni = { ...Pe
    },
    {
        version: ri,
        render: ii,
        hydrate: ai
    } = ni,
    oi = Number((ri || ``).split(`.`)[0]) > 17,
    si = Number((ri || ``).split(`.`)[0]) > 18;

function ci(e, t, n = {}) {
    let {
        useLegacyRender: r
    } = n;
    if (r || !oi) ii(e, t);
    else if (si) ti(async () => {
        let {
            default: {
                createRoot: e
            }
        } = await
        import (`./client-BCReQH00.js`).then(e => c(e.default, 1));
        return {
            default: {
                createRoot: e
            }
        }
    }, []).then(({
        default: {
            createRoot: n
        }
    }) => {
        let r = n(t);
        b.startTransition(() => {
            r.render(e)
        })
    });
    else {
        ni.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.usingClientEntryPoint = !0;
        let {
            createRoot: n
        } = ni;
        if (!n) throw Error(`createRoot not found`);
        let r = n(t);
        ni.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.usingClientEntryPoint = !1, b.startTransition(() => {
            r.render(e)
        })
    }
}

function B(e, t, n = {}) {
    let {
        useLegacyRender: r
    } = n;
    if (r || !oi) ai(e, t);
    else if (si) ti(async () => {
        let {
            default: {
                hydrateRoot: e
            }
        } = await
        import (`./client-BCReQH00.js`).then(e => c(e.default, 1));
        return {
            default: {
                hydrateRoot: e
            }
        }
    }, []).then(({
        default: {
            hydrateRoot: n
        }
    }) => {
        b.startTransition(() => {
            n(t, e)
        })
    });
    else {
        ni.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.usingClientEntryPoint = !0;
        let {
            hydrateRoot: n
        } = ni;
        if (!n) throw Error(`hydrateRoot not found`);
        b.startTransition(() => {
            n(t, e), ni.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.usingClientEntryPoint = !1
        })
    }
}

function li(e) {
    return document.readyState === `loading` ? new Promise(t => {
        document.addEventListener(`DOMContentLoaded`, () => t(e))
    }) : Promise.resolve(e)
}

function ui(e) {
    try {
        return JSON.parse(e || `{}`)
    } catch (t) {
        return console.error(`[SSG] On state deserialization -`, t, e), {}
    }
}

function di(e, t) {
    return !e || !t ? e || t || `` : (e[e.length - 1] === `/` && (e = e.substring(0, e.length - 1)), t[0] !== `/` && (t = `/${t}`), e + t)
}

function fi(e, t) {
    if (e === t) return `/`;
    let n = pi(t);
    return e.startsWith(n) ? e.slice(n.length - 1) : e
}

function pi(e) {
    return e[e.length - 1] === `/` ? e : `${e}/`
}

function mi(e) {
    return e[0] === `/` ? e : `/${e}`
}

function hi(e, t, n = []) {
    return e.map((e, r) => {
        let i = [...n, String(r)],
            a = typeof e.id == `string` ? e.id : i.join(`-`);
        if (e.id = a, gi(e)) return { ...e,
            ...t(e),
            id: a
        }; {
            let n = { ...e,
                ...t(e),
                id: a,
                children: void 0
            };
            return e.children && (n.children = hi(e.children, t, i)), n
        }
    })
}

function gi(e) {
    return e.index === !0
}

function _i(e) {
    return (0, y.jsx)(ke, { ...e
    })
}

function vi(e, t, n = {}) {
    let {
        transformState: r,
        rootContainer: i = `#root`,
        ssrWhenDev: a,
        getStyleCollector: o = null
    } = n, s = typeof window < `u`, c = e.basename ? ? `/`, {
        v7_startTransition: l = !0,
        ...u
    } = e.future ? ? {};
    async function d(n = !1, i) {
        let a = e.customCreateRouter ? ? Ar,
            l = n ? a(hi(e.routes, f), {
                basename: c,
                future: u
            }) : void 0,
            d = [],
            p = n ? () => {} : e => d.push(e),
            m = {
                isClient: s,
                routes: e.routes,
                router: l,
                routerOptions: e,
                onSSRAppRendered: p,
                triggerOnSSRAppRendered: () => Promise.all(d.map(e => e())),
                initialState: {},
                transformState: r,
                routePath: i,
                base: c,
                getStyleCollector: o,
                routerType: `remix`
            };
        n && (await li(), m.initialState = r ? .(window.__INITIAL_STATE__ || {}) || ui(window.__INITIAL_STATE__)), await t ? .(m);
        let h = m.initialState;
        return { ...m,
            initialState: h
        }
    }
    return s && (async () => {
        let t = typeof i == `string` ? document.querySelector(i) : i;
        if (!t) {
            typeof $jsdom > `u` && console.warn(`[vite-react-ssg] Root container not found.`);
            return
        }
        let r = Ye(e.routes, window.location, c) ? .filter(e => e.route.lazy);
        r && r ? .length > 0 && await Promise.all(r.map(async e => {
            let t = await e.route.lazy();
            Object.assign(e.route, { ...t,
                lazy: void 0
            })
        }));
        let a = await d(!0);
        window.__VITE_REACT_SSG_CONTEXT__ = a;
        let {
            router: o
        } = a, s = (0, y.jsx)(xe, {
            children: (0, y.jsx)(Br, {
                router: o,
                future: {
                    v7_startTransition: l
                }
            })
        });
        document.querySelector(`[data-server-rendered=true]`) === null ? ci(s, t, n) : B(s, t, n)
    })(), d;

    function f(e) {
        return document.querySelector(`[data-server-rendered=true]`) === null || (e.loader = async ({
            request: t
        }) => {
            {
                if (!window.__VITE_REACT_SSG_STATIC_LOADER_MANIFEST__) {
                    let e = di(c, `static-loader-data-manifest-${window.__VITE_REACT_SSG_HASH__}.json`);
                    window.__VITE_REACT_SSG_STATIC_LOADER_MANIFEST__ = await (await fetch(mi(e))).json()
                }
                let {
                    url: n
                } = t, {
                    pathname: r
                } = new URL(n);
                c !== `/` && (r = fi(r, c));
                let i = window.__VITE_REACT_SSG_STATIC_LOADER_MANIFEST__ ? .[r];
                if (!i) return null;
                if (window.__VITE_REACT_SSG_STATIC_LOADER_DATA__ || (window.__VITE_REACT_SSG_STATIC_LOADER_DATA__ = {}), !window.__VITE_REACT_SSG_STATIC_LOADER_DATA__[r]) {
                    let e = di(c, i);
                    window.__VITE_REACT_SSG_STATIC_LOADER_DATA__[r] = await (await fetch(mi(e))).json()
                }
                return window.__VITE_REACT_SSG_STATIC_LOADER_DATA__[r] ? .[e.id] ? ? null
            }
        }), e
    }
}
var yi = `https://rankter.app`,
    bi = `rankter`,
    xi = `hello@rankter.app`,
    Si = `ca-pub-2287450783611738`,
    Ci = {},
    wi = [`en`, `es`, `pt`, `de`, `fr`, `it`, `pl`, `no`, `et`, `lv`, `lt`],
    Ti = [`en`, `es`, `pt`, `de`, `fr`, `it`],
    Ei = e => Ti.includes(e),
    Di = {
        en: `English`,
        es: `Español`,
        pt: `Português`,
        de: `Deutsch`,
        fr: `Français`,
        it: `Italiano`,
        pl: `Polski`,
        no: `Norsk`,
        et: `Eesti`,
        lv: `Latviešu`,
        lt: `Lietuvių`
    },
    Oi = {
        hd: {
            width: 1080,
            height: 1920,
            label: `1080 × 1920 (HD)`
        }
    },
    ki = [{
        id: `Anton`,
        label: `Anton`
    }, {
        id: `Archivo Black`,
        label: `Archivo Black`
    }, {
        id: `Bebas Neue`,
        label: `Bebas Neue`
    }, {
        id: `Rubik`,
        label: `Rubik`
    }, {
        id: `Oswald`,
        label: `Oswald`
    }, {
        id: `Montserrat`,
        label: `Montserrat`
    }, {
        id: `Poppins`,
        label: `Poppins`
    }, {
        id: `Teko`,
        label: `Teko`
    }, {
        id: `Bangers`,
        label: `Bangers`
    }],
    Ai = [`#ffd21f`, `#f43f6b`, `#3ddc84`, `#4cc9f0`, `#ff8f3f`, `#ffffff`, `#000000`, `#0d0d12`],
    ji = null;

function Mi() {
    return ji || (ji = (async () => {
        typeof document > `u` || !(`fonts` in document) || (await Promise.all(ki.flatMap(e => [document.fonts.load(`72px "${e.id}"`), document.fonts.load(`bold 72px "${e.id}"`)])), await document.fonts.ready)
    })(), ji)
}
var Ni = {
    en: {
        meta: {
            title: `rankter — Ranking Video Maker`,
            description: `Make a Top 5 or Top 10 ranking video in your browser. Upload clips, rank them, add a bold title, and export a vertical 1080×1920 MP4. Free and private.`,
            ogTitle: `rankter — Make ranking videos in your browser`,
            ogDescription: `Upload clips, drag to rank them, style a title, and export a vertical MP4 with overlays burned in. Free and fully client-side.`,
            keywords: `countdown video maker, top 5 video, top 10 video, ranked video, tiktok countdown, reels maker, video ranking tool`
        },
        header: {
            tagline: `Ranking video maker`,
            languageLabel: `Language`,
            clipsCount: `{n} clips`,
            totalSuffix: `total`,
            renderNote: `in-browser render`,
            exportCta: `Export video`,
            guidesLink: `Guides`
        },
        upload: {
            dropHere: `Drop clips here`,
            browse: `Browse files`,
            hint: `MP4, MOV or WebM`,
            limitsNote: `Up to 60s and 500 MB per clip.`,
            errorTooLarge: `“{name}” is over the 500 MB limit.`,
            errorTooLong: `“{name}” is longer than 60 seconds.`,
            errorBadType: `“{name}” is not a supported video type.`,
            errorDecode: `“{name}” could not be read. Try a different file.`
        },
        clips: {
            heading: `Your ranking`,
            rank: `Rank`,
            captionPlaceholder: `Caption…`,
            remove: `Remove clip`,
            shuffle: `Shuffle`,
            empty: `Upload clips to start building your ranking.`,
            reorderHint: `Drag to set the play order. Each clip keeps its rank badge.`,
            clearAll: `Clear all`,
            clearConfirm: `Clear all clips and settings? This can't be undone.`
        },
        title: {
            heading: `Title`,
            textLabel: `Title text`,
            textPlaceholder: `TOP 5 MOMENTS`,
            charCount: `{n}/80`,
            highlightHint: `Tap a word to highlight it.`,
            highlightColor: `Highlight color`,
            font: `Font`,
            size: `Title size`,
            stroke: `Stroke width`,
            strokeColor: `Stroke color`,
            color: `Text color`
        },
        list: {
            heading: `Caption list`,
            size: `List size`,
            color: `Text color`,
            activeColor: `Active color`,
            position: `List position`,
            spacing: `Item spacing`,
            rainbow: `Rainbow rank numbers`,
            numberColor: `Number color`
        },
        layout: {
            heading: `Layout`,
            videoHeight: `Video height`,
            videoPosition: `Video position`,
            background: `Background`,
            watermark: `Watermark text`,
            watermarkPlaceholder: `e.g. @yourhandle (leave empty for none)`,
            watermarkAlign: `Watermark alignment`
        },
        preview: {
            heading: `Preview`,
            play: `Play`,
            pause: `Pause`,
            empty: `Your preview appears here.`
        },
        exportPanel: {
            heading: `Export`,
            button: `Export MP4`,
            resolution: `Resolution`,
            watermarkNote: ``,
            progressAudio: `Encoding audio…`,
            progressVideo: `Encoding video…`,
            progressFinalizing: `Finalizing…`,
            done: `Done! Your download should start automatically.`,
            needClips: `Add at least one clip to export.`,
            unsupported: `Your browser can’t export video`,
            unsupportedDetail: `Video export needs WebCodecs, available in Chrome, Edge and other Chromium-based browsers. Please switch to one of those to export.`,
            muteAudio: `Remove audio`
        },
        cover: {
            heading: `Cover / thumbnail`,
            add: `Add cover image`,
            remove: `Remove cover`,
            position: `Position`,
            start: `First frame`,
            end: `Last frame`,
            duration: `Duration`,
            hint: `Shown as the first or last frames — great as a title card or thumbnail.`
        },
        ads: {
            label: `Advertisement`
        },
        seo: {
            aboutHeading: `A free ranking video maker`,
            aboutBody: `rankter is a browser-based tool for building Top 5 and Top 10 ranking videos. Upload your clips, drag them into the order you want, add a punchy title with highlighted keywords, and export a vertical 1080×1920 MP4 ready for TikTok, Reels and Shorts. Everything runs on your device — your clips are never uploaded to a server.`,
            howHeading: `How to make a Top 5 ranking video`,
            steps: [`Upload your short clips (MP4, MOV or WebM).`, `Drag the cards to rank them, or hit Shuffle for a random order.`, `Write a title and tap keywords to highlight them.`, `Add a caption to each clip and tweak the fonts and colors.`, `Click Export to download your finished vertical MP4.`],
            faqHeading: `Frequently asked questions`,
            faqs: [{
                q: `Are my videos uploaded anywhere?`,
                a: `No. All video processing happens locally in your browser using WebCodecs — nothing is ever uploaded.`
            }, {
                q: `What format is the exported video?`,
                a: `A vertical 1080×1920 MP4 at 30fps with H.264 video and AAC audio — perfect for TikTok, Instagram Reels and YouTube Shorts.`
            }, {
                q: `Which browsers are supported?`,
                a: `Any Chromium-based browser with WebCodecs, such as Google Chrome or Microsoft Edge. Safari and Firefox are not yet supported for export.`
            }, {
                q: `Is it free?`,
                a: `Yes. rankter is free and runs entirely in your browser. Exports carry no forced watermark — you can add your own optional watermark text if you want one.`
            }]
        },
        footer: {
            privacy: `Your clips never leave your device — the whole studio runs inside your browser.`,
            privacyPolicy: `Privacy policy`,
            about: `About`,
            contact: `Contact`,
            changelog: `What’s new`,
            siteLinksLabel: `Site`,
            madeWith: `Made with ❤ for creators`,
            rights: `All rights reserved.`
        },
        landing: {
            cta: `Open the free studio`
        }
    },
    es: {
        meta: {
            title: `rankter — Creador de vídeos de cuenta atrás con ranking`,
            description: `Crea un vídeo de cuenta atrás Top 5 o Top 10 en tu navegador. Sube clips, ordénalos, añade un título y exporta un MP4 vertical 1080×1920. Gratis y privado.`,
            ogTitle: `rankter — Crea vídeos de cuenta atrás en tu navegador`,
            ogDescription: `Sube clips, arrástralos para ordenarlos, dale estilo a un título y exporta un MP4 vertical con los textos incrustados. Gratis y totalmente en el navegador.`,
            keywords: `creador de vídeos de cuenta atrás, vídeo top 5, vídeo top 10, vídeo con ranking, cuenta atrás tiktok, editor de reels`
        },
        header: {
            tagline: `Creador de vídeos de cuenta atrás con ranking`,
            languageLabel: `Idioma`,
            clipsCount: `{n} clips`,
            totalSuffix: `total`,
            renderNote: `renderizado en el navegador`,
            exportCta: `Exportar vídeo`,
            guidesLink: `Guías`
        },
        upload: {
            dropHere: `Suelta los clips aquí`,
            browse: `Elegir archivos`,
            hint: `MP4, MOV o WebM`,
            limitsNote: `Hasta 60 s y 500 MB por clip.`,
            errorTooLarge: `«{name}» supera el límite de 500 MB.`,
            errorTooLong: `«{name}» dura más de 60 segundos.`,
            errorBadType: `«{name}» no es un tipo de vídeo compatible.`,
            errorDecode: `No se pudo leer «{name}». Prueba con otro archivo.`
        },
        clips: {
            heading: `Tu ranking`,
            rank: `Puesto`,
            captionPlaceholder: `Texto…`,
            remove: `Eliminar clip`,
            shuffle: `Mezclar`,
            empty: `Sube clips para empezar a crear tu cuenta atrás.`,
            reorderHint: `Arrastra para el orden de reproducción. Cada clip mantiene su puesto.`,
            clearAll: `Borrar todo`,
            clearConfirm: `¿Borrar todos los clips y ajustes? No se puede deshacer.`
        },
        title: {
            heading: `Título`,
            textLabel: `Texto del título`,
            textPlaceholder: `TOP 5 MOMENTOS`,
            charCount: `{n}/80`,
            highlightHint: `Toca una palabra para resaltarla.`,
            highlightColor: `Color de resaltado`,
            font: `Fuente`,
            size: `Tamaño del título`,
            stroke: `Grosor del contorno`,
            strokeColor: `Color del contorno`,
            color: `Color del texto`
        },
        list: {
            heading: `Lista de textos`,
            size: `Tamaño de la lista`,
            color: `Color del texto`,
            activeColor: `Color activo`,
            position: `Posición de la lista`,
            spacing: `Espaciado entre ítems`,
            rainbow: `Números arcoíris`,
            numberColor: `Color de números`
        },
        layout: {
            heading: `Diseño`,
            videoHeight: `Altura del vídeo`,
            videoPosition: `Posición del vídeo`,
            background: `Fondo`,
            watermark: `Texto de marca de agua`,
            watermarkPlaceholder: `p. ej. @tuusuario (vacío = ninguna)`,
            watermarkAlign: `Alineación de la marca de agua`
        },
        preview: {
            heading: `Vista previa`,
            play: `Reproducir`,
            pause: `Pausar`,
            empty: `Tu vista previa aparecerá aquí.`
        },
        exportPanel: {
            heading: `Exportar`,
            button: `Exportar MP4`,
            resolution: `Resolución`,
            watermarkNote: ``,
            progressAudio: `Codificando audio…`,
            progressVideo: `Codificando vídeo…`,
            progressFinalizing: `Finalizando…`,
            done: `¡Listo! Tu descarga debería empezar automáticamente.`,
            needClips: `Añade al menos un clip para exportar.`,
            unsupported: `Tu navegador no puede exportar vídeo`,
            unsupportedDetail: `La exportación de vídeo necesita WebCodecs, disponible en Chrome, Edge y otros navegadores basados en Chromium. Cambia a uno de ellos para exportar.`,
            muteAudio: `Quitar audio`
        },
        cover: {
            heading: `Portada / miniatura`,
            add: `Añadir imagen de portada`,
            remove: `Quitar portada`,
            position: `Posición`,
            start: `Primer fotograma`,
            end: `Último fotograma`,
            duration: `Duración`,
            hint: `Se muestra como primeros o últimos fotogramas: ideal como carátula o miniatura.`
        },
        ads: {
            label: `Publicidad`
        },
        seo: {
            aboutHeading: `Un creador de vídeos de cuenta atrás gratuito`,
            aboutBody: `rankter es una herramienta en el navegador para crear vídeos de cuenta atrás Top 5 y Top 10. Sube tus clips, arrástralos al orden que quieras, añade un título contundente con palabras resaltadas y exporta un MP4 vertical de 1080×1920 listo para TikTok, Reels y Shorts. Todo se ejecuta en tu dispositivo: tus clips nunca se suben a un servidor.`,
            howHeading: `Cómo crear un vídeo de cuenta atrás Top 5`,
            steps: [`Sube tus clips cortos (MP4, MOV o WebM).`, `Arrastra las tarjetas para ordenarlas o pulsa Mezclar para un orden aleatorio.`, `Escribe un título y toca las palabras clave para resaltarlas.`, `Añade un texto a cada clip y ajusta las fuentes y los colores.`, `Haz clic en Exportar para descargar tu MP4 vertical terminado.`],
            faqHeading: `Preguntas frecuentes`,
            faqs: [{
                q: `¿Se suben mis vídeos a algún sitio?`,
                a: `No. Todo el procesamiento ocurre localmente en tu navegador con WebCodecs. Tus clips nunca salen de tu dispositivo.`
            }, {
                q: `¿En qué formato se exporta el vídeo?`,
                a: `Un MP4 vertical de 1080×1920 a 30 fps con vídeo H.264 y audio AAC, perfecto para TikTok, Instagram Reels y YouTube Shorts.`
            }, {
                q: `¿Qué navegadores son compatibles?`,
                a: `Cualquier navegador basado en Chromium con WebCodecs, como Google Chrome o Microsoft Edge. Safari y Firefox aún no admiten la exportación.`
            }, {
                q: `¿Es gratis?`,
                a: `Sí. rankter es gratis y funciona por completo en tu navegador. Las exportaciones no llevan ninguna marca de agua obligatoria: puedes añadir tu propio texto de marca de agua si quieres.`
            }]
        },
        footer: {
            privacy: `Tus clips nunca salen de tu dispositivo: todo el estudio funciona dentro de tu navegador.`,
            privacyPolicy: `Política de privacidad`,
            about: `Acerca de`,
            contact: `Contacto`,
            changelog: `Novedades`,
            siteLinksLabel: `Sitio`,
            madeWith: `Hecho con ❤ para creadores`,
            rights: `Todos los derechos reservados.`
        },
        landing: {
            cta: `Abrir el estudio gratis`
        }
    },
    pt: {
        meta: {
            title: `rankter — Criador de vídeos de contagem regressiva com ranking`,
            description: `Crie um vídeo de contagem regressiva Top 5 ou Top 10 no navegador. Envie clipes, ordene, adicione um título e exporte um MP4 vertical 1080×1920. Grátis e privado.`,
            ogTitle: `rankter — Crie vídeos de contagem regressiva no navegador`,
            ogDescription: `Envie clipes, arraste para ordená-los, estilize um título e exporte um MP4 vertical com os textos embutidos. Grátis e totalmente no navegador.`,
            keywords: `criador de vídeo de contagem regressiva, vídeo top 5, vídeo top 10, vídeo com ranking, contagem regressiva tiktok, editor de reels`
        },
        header: {
            tagline: `Criador de vídeos de contagem regressiva com ranking`,
            languageLabel: `Idioma`,
            clipsCount: `{n} clipes`,
            totalSuffix: `total`,
            renderNote: `renderizado no navegador`,
            exportCta: `Exportar vídeo`,
            guidesLink: `Guias`
        },
        upload: {
            dropHere: `Solte os clipes aqui`,
            browse: `Escolher arquivos`,
            hint: `MP4, MOV ou WebM`,
            limitsNote: `Até 60 s e 500 MB por clipe.`,
            errorTooLarge: `“{name}” ultrapassa o limite de 500 MB.`,
            errorTooLong: `“{name}” tem mais de 60 segundos.`,
            errorBadType: `“{name}” não é um tipo de vídeo compatível.`,
            errorDecode: `Não foi possível ler “{name}”. Tente outro arquivo.`
        },
        clips: {
            heading: `Seu ranking`,
            rank: `Posição`,
            captionPlaceholder: `Legenda…`,
            remove: `Remover clipe`,
            shuffle: `Embaralhar`,
            empty: `Envie clipes para começar a montar sua contagem regressiva.`,
            reorderHint: `Arraste para a ordem de reprodução. Cada clipe mantém sua posição.`,
            clearAll: `Limpar tudo`,
            clearConfirm: `Limpar todos os clipes e ajustes? Não é possível desfazer.`
        },
        title: {
            heading: `Título`,
            textLabel: `Texto do título`,
            textPlaceholder: `TOP 5 MOMENTOS`,
            charCount: `{n}/80`,
            highlightHint: `Toque em uma palavra para destacá-la.`,
            highlightColor: `Cor de destaque`,
            font: `Fonte`,
            size: `Tamanho do título`,
            stroke: `Espessura do contorno`,
            strokeColor: `Cor do contorno`,
            color: `Cor do texto`
        },
        list: {
            heading: `Lista de legendas`,
            size: `Tamanho da lista`,
            color: `Cor do texto`,
            activeColor: `Cor ativa`,
            position: `Posição da lista`,
            spacing: `Espaçamento entre itens`,
            rainbow: `Números arco-íris`,
            numberColor: `Cor dos números`
        },
        layout: {
            heading: `Layout`,
            videoHeight: `Altura do vídeo`,
            videoPosition: `Posição do vídeo`,
            background: `Fundo`,
            watermark: `Texto da marca d’água`,
            watermarkPlaceholder: `ex.: @seuperfil (vazio = nenhuma)`,
            watermarkAlign: `Alinhamento da marca d’água`
        },
        preview: {
            heading: `Prévia`,
            play: `Reproduzir`,
            pause: `Pausar`,
            empty: `Sua prévia aparece aqui.`
        },
        exportPanel: {
            heading: `Exportar`,
            button: `Exportar MP4`,
            resolution: `Resolução`,
            watermarkNote: ``,
            progressAudio: `Codificando áudio…`,
            progressVideo: `Codificando vídeo…`,
            progressFinalizing: `Finalizando…`,
            done: `Pronto! Seu download deve começar automaticamente.`,
            needClips: `Adicione pelo menos um clipe para exportar.`,
            unsupported: `Seu navegador não consegue exportar vídeo`,
            unsupportedDetail: `A exportação de vídeo precisa do WebCodecs, disponível no Chrome, Edge e outros navegadores baseados em Chromium. Troque para um deles para exportar.`,
            muteAudio: `Remover áudio`
        },
        cover: {
            heading: `Capa / miniatura`,
            add: `Adicionar imagem de capa`,
            remove: `Remover capa`,
            position: `Posição`,
            start: `Primeiro quadro`,
            end: `Último quadro`,
            duration: `Duração`,
            hint: `Exibida como primeiros ou últimos quadros — ótima como cartão de título ou miniatura.`
        },
        ads: {
            label: `Publicidade`
        },
        seo: {
            aboutHeading: `Um criador de vídeos de contagem regressiva grátis`,
            aboutBody: `O rankter é uma ferramenta de navegador para criar vídeos de contagem regressiva Top 5 e Top 10. Envie seus clipes, arraste-os para a ordem desejada, adicione um título de impacto com palavras destacadas e exporte um MP4 vertical de 1080×1920 pronto para TikTok, Reels e Shorts. Tudo roda no seu dispositivo — seus clipes nunca são enviados a um servidor.`,
            howHeading: `Como fazer um vídeo de contagem regressiva Top 5`,
            steps: [`Envie seus clipes curtos (MP4, MOV ou WebM).`, `Arraste os cartões para ordená-los ou toque em Embaralhar para uma ordem aleatória.`, `Escreva um título e toque nas palavras-chave para destacá-las.`, `Adicione uma legenda a cada clipe e ajuste as fontes e as cores.`, `Clique em Exportar para baixar seu MP4 vertical finalizado.`],
            faqHeading: `Perguntas frequentes`,
            faqs: [{
                q: `Meus vídeos são enviados para algum lugar?`,
                a: `Não. Todo o processamento acontece localmente no seu navegador com WebCodecs. Seus clipes nunca saem do seu dispositivo.`
            }, {
                q: `Em qual formato o vídeo é exportado?`,
                a: `Um MP4 vertical de 1080×1920 a 30 fps com vídeo H.264 e áudio AAC — perfeito para TikTok, Instagram Reels e YouTube Shorts.`
            }, {
                q: `Quais navegadores são compatíveis?`,
                a: `Qualquer navegador baseado em Chromium com WebCodecs, como Google Chrome ou Microsoft Edge. Safari e Firefox ainda não têm suporte para exportação.`
            }, {
                q: `É grátis?`,
                a: `Sim. O rankter é grátis e funciona inteiramente no seu navegador. As exportações não têm nenhuma marca d’água obrigatória — você pode adicionar seu próprio texto de marca d’água, se quiser.`
            }]
        },
        footer: {
            privacy: `Seus clipes nunca saem do seu dispositivo — todo o estúdio roda dentro do seu navegador.`,
            privacyPolicy: `Política de privacidade`,
            about: `Sobre`,
            contact: `Contato`,
            changelog: `Novidades`,
            siteLinksLabel: `Site`,
            madeWith: `Feito com ❤ para criadores`,
            rights: `Todos os direitos reservados.`
        },
        landing: {
            cta: `Abrir o estúdio grátis`
        }
    },
    de: {
        meta: {
            title: `rankter — Ranking-Video-Maker`,
            description: `Erstelle ein Top-5- oder Top-10-Ranking-Video im Browser. Clips hochladen, sortieren, Titel hinzufügen und als vertikales 1080×1920-MP4 exportieren. Gratis und privat.`,
            ogTitle: `rankter — Ranking-Videos direkt im Browser erstellen`,
            ogDescription: `Clips hochladen, per Drag-and-drop sortieren, einen Titel gestalten und ein vertikales MP4 mit eingebrannten Texten exportieren. Kostenlos und komplett im Browser.`,
            keywords: `countdown video maker, top 5 video, top 10 video, ranking video, tiktok countdown, reels ersteller, video ranking tool`
        },
        header: {
            tagline: `Ranking-Video-Maker`,
            languageLabel: `Sprache`,
            clipsCount: `{n} Clips`,
            totalSuffix: `gesamt`,
            renderNote: `Rendern im Browser`,
            exportCta: `Video exportieren`,
            guidesLink: `Ratgeber`
        },
        upload: {
            dropHere: `Clips hier ablegen`,
            browse: `Dateien auswählen`,
            hint: `MP4, MOV oder WebM`,
            limitsNote: `Bis zu 60 s und 500 MB pro Clip.`,
            errorTooLarge: `„{name}“ überschreitet das Limit von 500 MB.`,
            errorTooLong: `„{name}“ ist länger als 60 Sekunden.`,
            errorBadType: `„{name}“ ist kein unterstützter Videotyp.`,
            errorDecode: `„{name}“ konnte nicht gelesen werden. Versuche eine andere Datei.`
        },
        clips: {
            heading: `Dein Ranking`,
            rank: `Platz`,
            captionPlaceholder: `Beschriftung…`,
            remove: `Clip entfernen`,
            shuffle: `Mischen`,
            empty: `Lade Clips hoch, um dein Ranking zu erstellen.`,
            reorderHint: `Ziehen für die Abspielreihenfolge. Jeder Clip behält seinen Platz.`,
            clearAll: `Alle löschen`,
            clearConfirm: `Alle Clips und Einstellungen löschen? Kann nicht rückgängig gemacht werden.`
        },
        title: {
            heading: `Titel`,
            textLabel: `Titeltext`,
            textPlaceholder: `TOP 5 MOMENTE`,
            charCount: `{n}/80`,
            highlightHint: `Tippe ein Wort an, um es hervorzuheben.`,
            highlightColor: `Hervorhebungsfarbe`,
            font: `Schriftart`,
            size: `Titelgröße`,
            stroke: `Konturstärke`,
            strokeColor: `Konturfarbe`,
            color: `Textfarbe`
        },
        list: {
            heading: `Beschriftungsliste`,
            size: `Listengröße`,
            color: `Textfarbe`,
            activeColor: `Aktive Farbe`,
            position: `Listenposition`,
            spacing: `Elementabstand`,
            rainbow: `Regenbogen-Zahlen`,
            numberColor: `Zahlenfarbe`
        },
        layout: {
            heading: `Layout`,
            videoHeight: `Videohöhe`,
            videoPosition: `Videoposition`,
            background: `Hintergrund`,
            watermark: `Wasserzeichen-Text`,
            watermarkPlaceholder: `z. B. @deinname (leer = keins)`,
            watermarkAlign: `Wasserzeichen-Ausrichtung`
        },
        preview: {
            heading: `Vorschau`,
            play: `Abspielen`,
            pause: `Pause`,
            empty: `Deine Vorschau erscheint hier.`
        },
        exportPanel: {
            heading: `Export`,
            button: `MP4 exportieren`,
            resolution: `Auflösung`,
            watermarkNote: ``,
            progressAudio: `Audio wird kodiert…`,
            progressVideo: `Video wird kodiert…`,
            progressFinalizing: `Wird abgeschlossen…`,
            done: `Fertig! Dein Download sollte automatisch starten.`,
            needClips: `Füge mindestens einen Clip zum Exportieren hinzu.`,
            unsupported: `Dein Browser kann keine Videos exportieren`,
            unsupportedDetail: `Der Videoexport benötigt WebCodecs, verfügbar in Chrome, Edge und anderen Chromium-basierten Browsern. Bitte wechsle zu einem davon, um zu exportieren.`,
            muteAudio: `Audio entfernen`
        },
        cover: {
            heading: `Cover / Vorschaubild`,
            add: `Coverbild hinzufügen`,
            remove: `Cover entfernen`,
            position: `Position`,
            start: `Erstes Bild`,
            end: `Letztes Bild`,
            duration: `Dauer`,
            hint: `Wird als erste oder letzte Frames gezeigt – ideal als Titelkarte oder Vorschaubild.`
        },
        ads: {
            label: `Anzeige`
        },
        seo: {
            aboutHeading: `Ein kostenloser Ranking-Video-Maker`,
            aboutBody: `rankter ist ein Browser-Tool zum Erstellen von Top-5- und Top-10-Ranking-Videos. Lade deine Clips hoch, ziehe sie in die gewünschte Reihenfolge, füge einen prägnanten Titel mit hervorgehobenen Schlüsselwörtern hinzu und exportiere ein vertikales 1080×1920-MP4 – bereit für TikTok, Reels und Shorts. Alles läuft auf deinem Gerät – deine Clips werden nie auf einen Server hochgeladen.`,
            howHeading: `So erstellst du ein Top-5-Ranking-Video`,
            steps: [`Lade deine kurzen Clips hoch (MP4, MOV oder WebM).`, `Ziehe die Karten zum Sortieren oder tippe auf Mischen für eine zufällige Reihenfolge.`, `Schreibe einen Titel und tippe Schlüsselwörter an, um sie hervorzuheben.`, `Füge jedem Clip eine Beschriftung hinzu und passe Schriften und Farben an.`, `Klicke auf Exportieren, um dein fertiges vertikales MP4 herunterzuladen.`],
            faqHeading: `Häufig gestellte Fragen`,
            faqs: [{
                q: `Werden meine Videos irgendwohin hochgeladen?`,
                a: `Nein. Die gesamte Verarbeitung erfolgt lokal in deinem Browser mit WebCodecs. Deine Clips verlassen nie dein Gerät.`
            }, {
                q: `In welchem Format wird das Video exportiert?`,
                a: `Ein vertikales 1080×1920-MP4 mit 30 fps, H.264-Video und AAC-Audio – perfekt für TikTok, Instagram Reels und YouTube Shorts.`
            }, {
                q: `Welche Browser werden unterstützt?`,
                a: `Jeder Chromium-basierte Browser mit WebCodecs, etwa Google Chrome oder Microsoft Edge. Safari und Firefox werden für den Export noch nicht unterstützt.`
            }, {
                q: `Ist es kostenlos?`,
                a: `Ja. rankter ist kostenlos und läuft vollständig in deinem Browser. Exporte enthalten kein erzwungenes Wasserzeichen – du kannst optional deinen eigenen Wasserzeichen-Text hinzufügen.`
            }]
        },
        footer: {
            privacy: `Deine Clips verlassen nie dein Gerät – das gesamte Studio läuft in deinem Browser.`,
            privacyPolicy: `Datenschutzerklärung`,
            about: `Über uns`,
            contact: `Kontakt`,
            changelog: `Neuigkeiten`,
            siteLinksLabel: `Website`,
            madeWith: `Mit ❤ für Creator gemacht`,
            rights: `Alle Rechte vorbehalten.`
        },
        landing: {
            cta: `Kostenloses Studio öffnen`
        }
    },
    fr: {
        meta: {
            title: `rankter — Créateur de vidéos de compte à rebours classé`,
            description: `Crée une vidéo de compte à rebours Top 5 ou Top 10 dans ton navigateur. Importe des clips, classe-les, ajoute un titre et exporte un MP4 vertical 1080×1920. Gratuit et privé.`,
            ogTitle: `rankter — Créez des vidéos de compte à rebours dans le navigateur`,
            ogDescription: `Importez des clips, glissez-les pour les classer, stylisez un titre et exportez un MP4 vertical avec les textes incrustés. Gratuit et entièrement côté navigateur.`,
            keywords: `créateur de vidéo compte à rebours, vidéo top 5, vidéo top 10, vidéo classement, compte à rebours tiktok, éditeur de reels`
        },
        header: {
            tagline: `Créateur de vidéos de compte à rebours classé`,
            languageLabel: `Langue`,
            clipsCount: `{n} clips`,
            totalSuffix: `au total`,
            renderNote: `rendu dans le navigateur`,
            exportCta: `Exporter la vidéo`,
            guidesLink: `Guides`
        },
        upload: {
            dropHere: `Déposez les clips ici`,
            browse: `Parcourir les fichiers`,
            hint: `MP4, MOV ou WebM`,
            limitsNote: `Jusqu’à 60 s et 500 Mo par clip.`,
            errorTooLarge: `« {name} » dépasse la limite de 500 Mo.`,
            errorTooLong: `« {name} » dure plus de 60 secondes.`,
            errorBadType: `« {name} » n’est pas un type de vidéo pris en charge.`,
            errorDecode: `Impossible de lire « {name} ». Essayez un autre fichier.`
        },
        clips: {
            heading: `Votre classement`,
            rank: `Rang`,
            captionPlaceholder: `Légende…`,
            remove: `Supprimer le clip`,
            shuffle: `Mélanger`,
            empty: `Importez des clips pour commencer votre compte à rebours.`,
            reorderHint: `Glissez pour l’ordre de lecture. Chaque clip garde son rang.`,
            clearAll: `Tout effacer`,
            clearConfirm: `Effacer tous les clips et réglages ? Action irréversible.`
        },
        title: {
            heading: `Titre`,
            textLabel: `Texte du titre`,
            textPlaceholder: `TOP 5 MOMENTS`,
            charCount: `{n}/80`,
            highlightHint: `Touchez un mot pour le surligner.`,
            highlightColor: `Couleur de surlignage`,
            font: `Police`,
            size: `Taille du titre`,
            stroke: `Épaisseur du contour`,
            strokeColor: `Couleur du contour`,
            color: `Couleur du texte`
        },
        list: {
            heading: `Liste des légendes`,
            size: `Taille de la liste`,
            color: `Couleur du texte`,
            activeColor: `Couleur active`,
            position: `Position de la liste`,
            spacing: `Espacement des éléments`,
            rainbow: `Numéros arc-en-ciel`,
            numberColor: `Couleur des numéros`
        },
        layout: {
            heading: `Mise en page`,
            videoHeight: `Hauteur de la vidéo`,
            videoPosition: `Position de la vidéo`,
            background: `Arrière-plan`,
            watermark: `Texte du filigrane`,
            watermarkPlaceholder: `ex. @votrecompte (vide = aucun)`,
            watermarkAlign: `Alignement du filigrane`
        },
        preview: {
            heading: `Aperçu`,
            play: `Lire`,
            pause: `Pause`,
            empty: `Votre aperçu apparaît ici.`
        },
        exportPanel: {
            heading: `Exporter`,
            button: `Exporter en MP4`,
            resolution: `Résolution`,
            watermarkNote: ``,
            progressAudio: `Encodage de l’audio…`,
            progressVideo: `Encodage de la vidéo…`,
            progressFinalizing: `Finalisation…`,
            done: `Terminé ! Votre téléchargement devrait démarrer automatiquement.`,
            needClips: `Ajoutez au moins un clip pour exporter.`,
            unsupported: `Votre navigateur ne peut pas exporter de vidéo`,
            unsupportedDetail: `L’export vidéo nécessite WebCodecs, disponible dans Chrome, Edge et d’autres navigateurs basés sur Chromium. Veuillez passer à l’un d’eux pour exporter.`,
            muteAudio: `Supprimer l’audio`
        },
        cover: {
            heading: `Couverture / miniature`,
            add: `Ajouter une image de couverture`,
            remove: `Supprimer la couverture`,
            position: `Position`,
            start: `Première image`,
            end: `Dernière image`,
            duration: `Durée`,
            hint: `Affichée comme premières ou dernières images — idéale comme carte de titre ou miniature.`
        },
        ads: {
            label: `Publicité`
        },
        seo: {
            aboutHeading: `Un créateur de vidéos de compte à rebours gratuit`,
            aboutBody: `rankter est un outil en ligne pour créer des vidéos de compte à rebours Top 5 et Top 10. Importez vos clips, glissez-les dans l’ordre souhaité, ajoutez un titre percutant avec des mots-clés surlignés et exportez un MP4 vertical 1080×1920 prêt pour TikTok, Reels et Shorts. Tout s’exécute sur votre appareil : vos clips ne sont jamais envoyés à un serveur.`,
            howHeading: `Comment créer une vidéo de compte à rebours Top 5`,
            steps: [`Importez vos clips courts (MP4, MOV ou WebM).`, `Glissez les cartes pour les classer ou appuyez sur Mélanger pour un ordre aléatoire.`, `Écrivez un titre et touchez les mots-clés pour les surligner.`, `Ajoutez une légende à chaque clip et ajustez les polices et les couleurs.`, `Cliquez sur Exporter pour télécharger votre MP4 vertical terminé.`],
            faqHeading: `Questions fréquentes`,
            faqs: [{
                q: `Mes vidéos sont-elles envoyées quelque part ?`,
                a: `Non. Tout le traitement se fait localement dans votre navigateur avec WebCodecs. Vos clips ne quittent jamais votre appareil.`
            }, {
                q: `Dans quel format la vidéo est-elle exportée ?`,
                a: `Un MP4 vertical 1080×1920 à 30 ips avec vidéo H.264 et audio AAC — parfait pour TikTok, Instagram Reels et YouTube Shorts.`
            }, {
                q: `Quels navigateurs sont pris en charge ?`,
                a: `Tout navigateur basé sur Chromium avec WebCodecs, comme Google Chrome ou Microsoft Edge. Safari et Firefox ne prennent pas encore en charge l’export.`
            }, {
                q: `Est-ce gratuit ?`,
                a: `Oui. rankter est gratuit et fonctionne entièrement dans ton navigateur. Les exports ne portent aucun filigrane imposé — tu peux ajouter ton propre texte de filigrane si tu le souhaites.`
            }]
        },
        footer: {
            privacy: `Vos clips ne quittent jamais votre appareil — tout le studio tourne dans votre navigateur.`,
            privacyPolicy: `Politique de confidentialité`,
            about: `À propos`,
            contact: `Contact`,
            changelog: `Nouveautés`,
            siteLinksLabel: `Site`,
            madeWith: `Fait avec ❤ pour les créateurs`,
            rights: `Tous droits réservés.`
        },
        landing: {
            cta: `Ouvrir le studio gratuit`
        }
    },
    it: {
        meta: {
            title: `rankter — Creatore di video conto alla rovescia con classifica`,
            description: `Crea un video conto alla rovescia Top 5 o Top 10 nel browser. Carica clip, ordinale, aggiungi un titolo ed esporta un MP4 verticale 1080×1920. Gratis e privato.`,
            ogTitle: `rankter — Crea video conto alla rovescia nel browser`,
            ogDescription: `Carica clip, trascinale per ordinarle, personalizza un titolo ed esporta un MP4 verticale con i testi incorporati. Gratis e completamente lato browser.`,
            keywords: `creatore video conto alla rovescia, video top 5, video top 10, video classifica, conto alla rovescia tiktok, editor reels`
        },
        header: {
            tagline: `Creatore di video conto alla rovescia con classifica`,
            languageLabel: `Lingua`,
            clipsCount: `{n} clip`,
            totalSuffix: `totale`,
            renderNote: `render nel browser`,
            exportCta: `Esporta video`,
            guidesLink: `Guide`
        },
        upload: {
            dropHere: `Trascina qui le clip`,
            browse: `Scegli file`,
            hint: `MP4, MOV o WebM`,
            limitsNote: `Fino a 60 s e 500 MB per clip.`,
            errorTooLarge: `«{name}» supera il limite di 500 MB.`,
            errorTooLong: `«{name}» dura più di 60 secondi.`,
            errorBadType: `«{name}» non è un tipo di video supportato.`,
            errorDecode: `Impossibile leggere «{name}». Prova un altro file.`
        },
        clips: {
            heading: `La tua classifica`,
            rank: `Posizione`,
            captionPlaceholder: `Didascalia…`,
            remove: `Rimuovi clip`,
            shuffle: `Mescola`,
            empty: `Carica clip per iniziare il tuo conto alla rovescia.`,
            reorderHint: `Trascina per l’ordine di riproduzione. Ogni clip mantiene la sua posizione.`,
            clearAll: `Cancella tutto`,
            clearConfirm: `Cancellare tutte le clip e le impostazioni? Non è reversibile.`
        },
        title: {
            heading: `Titolo`,
            textLabel: `Testo del titolo`,
            textPlaceholder: `TOP 5 MOMENTI`,
            charCount: `{n}/80`,
            highlightHint: `Tocca una parola per evidenziarla.`,
            highlightColor: `Colore evidenziazione`,
            font: `Carattere`,
            size: `Dimensione titolo`,
            stroke: `Spessore contorno`,
            strokeColor: `Colore contorno`,
            color: `Colore testo`
        },
        list: {
            heading: `Elenco didascalie`,
            size: `Dimensione elenco`,
            color: `Colore testo`,
            activeColor: `Colore attivo`,
            position: `Posizione elenco`,
            spacing: `Spaziatura elementi`,
            rainbow: `Numeri arcobaleno`,
            numberColor: `Colore dei numeri`
        },
        layout: {
            heading: `Layout`,
            videoHeight: `Altezza video`,
            videoPosition: `Posizione video`,
            background: `Sfondo`,
            watermark: `Testo filigrana`,
            watermarkPlaceholder: `es. @tuonome (vuoto = nessuna)`,
            watermarkAlign: `Allineamento filigrana`
        },
        preview: {
            heading: `Anteprima`,
            play: `Riproduci`,
            pause: `Pausa`,
            empty: `La tua anteprima appare qui.`
        },
        exportPanel: {
            heading: `Esporta`,
            button: `Esporta MP4`,
            resolution: `Risoluzione`,
            watermarkNote: ``,
            progressAudio: `Codifica audio…`,
            progressVideo: `Codifica video…`,
            progressFinalizing: `Finalizzazione…`,
            done: `Fatto! Il download dovrebbe iniziare automaticamente.`,
            needClips: `Aggiungi almeno una clip per esportare.`,
            unsupported: `Il tuo browser non può esportare video`,
            unsupportedDetail: `L’esportazione video richiede WebCodecs, disponibile in Chrome, Edge e altri browser basati su Chromium. Passa a uno di essi per esportare.`,
            muteAudio: `Rimuovi audio`
        },
        cover: {
            heading: `Copertina / miniatura`,
            add: `Aggiungi immagine di copertina`,
            remove: `Rimuovi copertina`,
            position: `Posizione`,
            start: `Primo fotogramma`,
            end: `Ultimo fotogramma`,
            duration: `Durata`,
            hint: `Mostrata come primi o ultimi fotogrammi — ottima come cartello o miniatura.`
        },
        ads: {
            label: `Pubblicità`
        },
        seo: {
            aboutHeading: `Un creatore gratuito di video conto alla rovescia`,
            aboutBody: `rankter è uno strumento nel browser per creare video conto alla rovescia Top 5 e Top 10. Carica le tue clip, trascinale nell’ordine che preferisci, aggiungi un titolo d’impatto con parole evidenziate ed esporta un MP4 verticale 1080×1920 pronto per TikTok, Reels e Shorts. Tutto avviene sul tuo dispositivo: le clip non vengono mai caricate su un server.`,
            howHeading: `Come creare un video conto alla rovescia Top 5`,
            steps: [`Carica le tue clip brevi (MP4, MOV o WebM).`, `Trascina le schede per ordinarle o tocca Mescola per un ordine casuale.`, `Scrivi un titolo e tocca le parole chiave per evidenziarle.`, `Aggiungi una didascalia a ogni clip e regola caratteri e colori.`, `Fai clic su Esporta per scaricare il tuo MP4 verticale finito.`],
            faqHeading: `Domande frequenti`,
            faqs: [{
                q: `I miei video vengono caricati da qualche parte?`,
                a: `No. Tutta l’elaborazione avviene localmente nel tuo browser con WebCodecs. Le tue clip non lasciano mai il dispositivo.`
            }, {
                q: `In che formato viene esportato il video?`,
                a: `Un MP4 verticale 1080×1920 a 30 fps con video H.264 e audio AAC, perfetto per TikTok, Instagram Reels e YouTube Shorts.`
            }, {
                q: `Quali browser sono supportati?`,
                a: `Qualsiasi browser basato su Chromium con WebCodecs, come Google Chrome o Microsoft Edge. Safari e Firefox non supportano ancora l’esportazione.`
            }, {
                q: `È gratis?`,
                a: `Sì. rankter è gratuito e funziona interamente nel tuo browser.`
            }]
        },
        footer: {
            privacy: `I tuoi clip non lasciano mai il tuo dispositivo: tutto lo studio funziona nel tuo browser.`,
            privacyPolicy: `Informativa sulla privacy`,
            about: `Chi siamo`,
            contact: `Contatti`,
            changelog: `Novità`,
            siteLinksLabel: `Sito`,
            madeWith: `Fatto con ❤ per i creator`,
            rights: `Tutti i diritti riservati.`
        },
        landing: {
            cta: `Apri lo studio gratis`
        }
    },
    pl: {
        meta: {
            title: `rankter — Kreator wideo z odliczaniem i rankingiem`,
            description: `Stwórz wideo z odliczaniem Top 5 lub Top 10 w przeglądarce. Prześlij klipy, uszereguj, dodaj tytuł i wyeksportuj pionowe MP4 1080×1920. Za darmo i prywatnie.`,
            ogTitle: `rankter — Twórz wideo z odliczaniem w przeglądarce`,
            ogDescription: `Prześlij klipy, przeciągnij, aby je uszeregować, dostosuj tytuł i wyeksportuj pionowe MP4 z wtopionymi napisami. Za darmo i w pełni po stronie przeglądarki.`,
            keywords: `kreator wideo z odliczaniem, wideo top 5, wideo top 10, wideo ranking, odliczanie tiktok, edytor reels`
        },
        header: {
            tagline: `Kreator wideo z odliczaniem i rankingiem`,
            languageLabel: `Język`,
            clipsCount: `{n} klipów`,
            totalSuffix: `łącznie`,
            renderNote: `render w przeglądarce`,
            exportCta: `Eksportuj wideo`,
            guidesLink: `Poradniki`
        },
        upload: {
            dropHere: `Upuść klipy tutaj`,
            browse: `Wybierz pliki`,
            hint: `MP4, MOV lub WebM`,
            limitsNote: `Do 60 s i 500 MB na klip.`,
            errorTooLarge: `„{name}” przekracza limit 500 MB.`,
            errorTooLong: `„{name}” trwa dłużej niż 60 sekund.`,
            errorBadType: `„{name}” to nieobsługiwany typ wideo.`,
            errorDecode: `Nie udało się odczytać „{name}”. Spróbuj innego pliku.`
        },
        clips: {
            heading: `Twój ranking`,
            rank: `Miejsce`,
            captionPlaceholder: `Podpis…`,
            remove: `Usuń klip`,
            shuffle: `Wymieszaj`,
            empty: `Prześlij klipy, aby rozpocząć odliczanie.`,
            reorderHint: `Przeciągnij, by ustawić kolejność. Każdy klip zachowuje swoją pozycję.`,
            clearAll: `Wyczyść wszystko`,
            clearConfirm: `Wyczyścić wszystkie klipy i ustawienia? Nie można cofnąć.`
        },
        title: {
            heading: `Tytuł`,
            textLabel: `Tekst tytułu`,
            textPlaceholder: `TOP 5 MOMENTÓW`,
            charCount: `{n}/80`,
            highlightHint: `Dotknij słowo, aby je wyróżnić.`,
            highlightColor: `Kolor wyróżnienia`,
            font: `Czcionka`,
            size: `Rozmiar tytułu`,
            stroke: `Grubość obrysu`,
            strokeColor: `Kolor obrysu`,
            color: `Kolor tekstu`
        },
        list: {
            heading: `Lista podpisów`,
            size: `Rozmiar listy`,
            color: `Kolor tekstu`,
            activeColor: `Kolor aktywny`,
            position: `Pozycja listy`,
            spacing: `Odstęp elementów`,
            rainbow: `Tęczowe numery`,
            numberColor: `Kolor numerów`
        },
        layout: {
            heading: `Układ`,
            videoHeight: `Wysokość wideo`,
            videoPosition: `Pozycja wideo`,
            background: `Tło`,
            watermark: `Tekst znaku wodnego`,
            watermarkPlaceholder: `np. @twojnick (puste = brak)`,
            watermarkAlign: `Wyrównanie znaku wodnego`
        },
        preview: {
            heading: `Podgląd`,
            play: `Odtwórz`,
            pause: `Pauza`,
            empty: `Twój podgląd pojawi się tutaj.`
        },
        exportPanel: {
            heading: `Eksport`,
            button: `Eksportuj MP4`,
            resolution: `Rozdzielczość`,
            watermarkNote: ``,
            progressAudio: `Kodowanie dźwięku…`,
            progressVideo: `Kodowanie wideo…`,
            progressFinalizing: `Finalizowanie…`,
            done: `Gotowe! Pobieranie powinno rozpocząć się automatycznie.`,
            needClips: `Dodaj co najmniej jeden klip, aby wyeksportować.`,
            unsupported: `Twoja przeglądarka nie może eksportować wideo`,
            unsupportedDetail: `Eksport wideo wymaga WebCodecs, dostępnego w Chrome, Edge i innych przeglądarkach opartych na Chromium. Przełącz się na jedną z nich, aby eksportować.`,
            muteAudio: `Usuń dźwięk`
        },
        cover: {
            heading: `Okładka / miniatura`,
            add: `Dodaj obraz okładki`,
            remove: `Usuń okładkę`,
            position: `Pozycja`,
            start: `Pierwsza klatka`,
            end: `Ostatnia klatka`,
            duration: `Czas trwania`,
            hint: `Pokazywana jako pierwsze lub ostatnie klatki — świetna jako plansza tytułowa lub miniatura.`
        },
        ads: {
            label: `Reklama`
        },
        seo: {
            aboutHeading: `Darmowy kreator wideo z odliczaniem`,
            aboutBody: `rankter to narzędzie działające w przeglądarce do tworzenia wideo z odliczaniem Top 5 i Top 10. Prześlij klipy, przeciągnij je w wybranej kolejności, dodaj mocny tytuł z wyróżnionymi słowami i wyeksportuj pionowy plik MP4 1080×1920 gotowy na TikTok, Reels i Shorts. Wszystko działa na Twoim urządzeniu — klipy nigdy nie są przesyłane na serwer.`,
            howHeading: `Jak zrobić wideo z odliczaniem Top 5`,
            steps: [`Prześlij swoje krótkie klipy (MP4, MOV lub WebM).`, `Przeciągnij karty, aby je uszeregować, lub dotknij Wymieszaj dla losowej kolejności.`, `Napisz tytuł i dotknij słów kluczowych, aby je wyróżnić.`, `Dodaj podpis do każdego klipu i dostosuj czcionki oraz kolory.`, `Kliknij Eksportuj, aby pobrać gotowe pionowe MP4.`],
            faqHeading: `Najczęściej zadawane pytania`,
            faqs: [{
                q: `Czy moje filmy są gdzieś przesyłane?`,
                a: `Nie. Całe przetwarzanie odbywa się lokalnie w przeglądarce za pomocą WebCodecs. Twoje klipy nigdy nie opuszczają urządzenia.`
            }, {
                q: `W jakim formacie eksportowane jest wideo?`,
                a: `Pionowy plik MP4 1080×1920 w 30 kl./s z wideo H.264 i dźwiękiem AAC — idealny na TikTok, Instagram Reels i YouTube Shorts.`
            }, {
                q: `Które przeglądarki są obsługiwane?`,
                a: `Każda przeglądarka oparta na Chromium z WebCodecs, np. Google Chrome lub Microsoft Edge. Safari i Firefox nie obsługują jeszcze eksportu.`
            }, {
                q: `Czy to darmowe?`,
                a: `Tak. rankter jest darmowy i działa w całości w Twojej przeglądarce.`
            }]
        },
        footer: {
            privacy: `Twoje klipy nigdy nie opuszczają urządzenia — całe studio działa w Twojej przeglądarce.`,
            privacyPolicy: `Polityka prywatności`,
            about: `O nas`,
            contact: `Kontakt`,
            changelog: `Nowości`,
            siteLinksLabel: `Strona`,
            madeWith: `Zrobione z ❤ dla twórców`,
            rights: `Wszelkie prawa zastrzeżone.`
        },
        landing: {
            cta: `Otwórz darmowe studio`
        }
    },
    no: {
        meta: {
            title: `rankter — Lag nedtellingsvideo med rangering`,
            description: `Lag en Topp 5- eller Topp 10-nedtellingsvideo i nettleseren. Last opp klipp, ranger dem, legg til en tittel og eksporter en vertikal 1080×1920 MP4. Gratis og privat.`,
            ogTitle: `rankter — Lag nedtellingsvideoer i nettleseren`,
            ogDescription: `Last opp klipp, dra for å rangere dem, style en tittel og eksporter en vertikal MP4 med tekst brent inn. Gratis og helt i nettleseren.`,
            keywords: `nedtellingsvideo, topp 5 video, topp 10 video, rangeringsvideo, tiktok nedtelling, reels-verktøy`
        },
        header: {
            tagline: `Lag nedtellingsvideo med rangering`,
            languageLabel: `Språk`,
            clipsCount: `{n} klipp`,
            totalSuffix: `totalt`,
            renderNote: `render i nettleseren`,
            exportCta: `Eksporter video`,
            guidesLink: `Guider`
        },
        upload: {
            dropHere: `Slipp klipp her`,
            browse: `Velg filer`,
            hint: `MP4, MOV eller WebM`,
            limitsNote: `Opptil 60 s og 500 MB per klipp.`,
            errorTooLarge: `«{name}» overstiger grensen på 500 MB.`,
            errorTooLong: `«{name}» er lengre enn 60 sekunder.`,
            errorBadType: `«{name}» er ikke en støttet videotype.`,
            errorDecode: `Kunne ikke lese «{name}». Prøv en annen fil.`
        },
        clips: {
            heading: `Din rangering`,
            rank: `Plass`,
            captionPlaceholder: `Tekst…`,
            remove: `Fjern klipp`,
            shuffle: `Bland`,
            empty: `Last opp klipp for å starte nedtellingen.`,
            reorderHint: `Dra for avspillingsrekkefølgen. Hvert klipp beholder plassen sin.`,
            clearAll: `Tøm alt`,
            clearConfirm: `Tømme alle klipp og innstillinger? Kan ikke angres.`
        },
        title: {
            heading: `Tittel`,
            textLabel: `Titteltekst`,
            textPlaceholder: `TOPP 5 ØYEBLIKK`,
            charCount: `{n}/80`,
            highlightHint: `Trykk på et ord for å utheve det.`,
            highlightColor: `Uthevingsfarge`,
            font: `Skrifttype`,
            size: `Tittelstørrelse`,
            stroke: `Konturtykkelse`,
            strokeColor: `Konturfarge`,
            color: `Tekstfarge`
        },
        list: {
            heading: `Tekstliste`,
            size: `Liststørrelse`,
            color: `Tekstfarge`,
            activeColor: `Aktiv farge`,
            position: `Listeposisjon`,
            spacing: `Elementavstand`,
            rainbow: `Regnbuetall`,
            numberColor: `Tallfarge`
        },
        layout: {
            heading: `Oppsett`,
            videoHeight: `Videohøyde`,
            videoPosition: `Videoposisjon`,
            background: `Bakgrunn`,
            watermark: `Vannmerketekst`,
            watermarkPlaceholder: `f.eks. @ditthandle (tom = ingen)`,
            watermarkAlign: `Vannmerkejustering`
        },
        preview: {
            heading: `Forhåndsvisning`,
            play: `Spill av`,
            pause: `Pause`,
            empty: `Forhåndsvisningen vises her.`
        },
        exportPanel: {
            heading: `Eksporter`,
            button: `Eksporter MP4`,
            resolution: `Oppløsning`,
            watermarkNote: ``,
            progressAudio: `Koder lyd…`,
            progressVideo: `Koder video…`,
            progressFinalizing: `Fullfører…`,
            done: `Ferdig! Nedlastingen skal starte automatisk.`,
            needClips: `Legg til minst ett klipp for å eksportere.`,
            unsupported: `Nettleseren din kan ikke eksportere video`,
            unsupportedDetail: `Videoeksport krever WebCodecs, tilgjengelig i Chrome, Edge og andre Chromium-baserte nettlesere. Bytt til en av dem for å eksportere.`,
            muteAudio: `Fjern lyd`
        },
        cover: {
            heading: `Omslag / miniatyr`,
            add: `Legg til omslagsbilde`,
            remove: `Fjern omslag`,
            position: `Posisjon`,
            start: `Første bilde`,
            end: `Siste bilde`,
            duration: `Varighet`,
            hint: `Vises som første eller siste bilder — flott som tittelkort eller miniatyr.`
        },
        ads: {
            label: `Annonse`
        },
        seo: {
            aboutHeading: `En gratis nedtellingsvideo-lager`,
            aboutBody: `rankter er et nettleserverktøy for å lage Topp 5- og Topp 10-nedtellingsvideoer. Last opp klippene dine, dra dem i ønsket rekkefølge, legg til en slagkraftig tittel med uthevede ord, og eksporter en vertikal 1080×1920 MP4 klar for TikTok, Reels og Shorts. Alt kjører på enheten din – klippene lastes aldri opp til en server.`,
            howHeading: `Slik lager du en Topp 5-nedtellingsvideo`,
            steps: [`Last opp de korte klippene dine (MP4, MOV eller WebM).`, `Dra kortene for å rangere dem, eller trykk Bland for tilfeldig rekkefølge.`, `Skriv en tittel og trykk på nøkkelord for å utheve dem.`, `Legg til tekst på hvert klipp og juster skrifter og farger.`, `Klikk Eksporter for å laste ned den ferdige vertikale MP4-en.`],
            faqHeading: `Ofte stilte spørsmål`,
            faqs: [{
                q: `Lastes videoene mine opp noe sted?`,
                a: `Nei. All behandling skjer lokalt i nettleseren med WebCodecs. Klippene dine forlater aldri enheten.`
            }, {
                q: `Hvilket format eksporteres videoen i?`,
                a: `En vertikal 1080×1920 MP4 på 30 bilder/s med H.264-video og AAC-lyd – perfekt for TikTok, Instagram Reels og YouTube Shorts.`
            }, {
                q: `Hvilke nettlesere støttes?`,
                a: `Enhver Chromium-basert nettleser med WebCodecs, som Google Chrome eller Microsoft Edge. Safari og Firefox støtter ennå ikke eksport.`
            }, {
                q: `Er det gratis?`,
                a: `Ja. rankter er gratis og kjører helt i nettleseren din.`
            }]
        },
        footer: {
            privacy: `Klippene dine forlater aldri enheten din – hele studioet kjører i nettleseren din.`,
            privacyPolicy: `Personvernerklæring`,
            about: `Om oss`,
            contact: `Kontakt`,
            changelog: `Nyheter`,
            siteLinksLabel: `Nettsted`,
            madeWith: `Laget med ❤ for skapere`,
            rights: `Med enerett.`
        },
        landing: {
            cta: `Åpne det gratis studioet`
        }
    },
    et: {
        meta: {
            title: `rankter — Edetabeli tagasiloenduse video tegija`,
            description: `Tee brauseris Top 5 või Top 10 tagasiloenduse video. Laadi üles klipid, järjesta, lisa pealkiri ja ekspordi vertikaalne 1080×1920 MP4. Tasuta ja privaatne.`,
            ogTitle: `rankter — Tee tagasiloenduse videoid brauseris`,
            ogDescription: `Laadi üles klipid, lohista need järjekorda, kujunda pealkiri ja ekspordi vertikaalne MP4 sissepõletatud tekstiga. Tasuta ja täielikult brauseris.`,
            keywords: `tagasiloenduse video tegija, top 5 video, top 10 video, edetabeli video, tiktok tagasiloendus, reels tööriist`
        },
        header: {
            tagline: `Edetabeli tagasiloenduse video tegija`,
            languageLabel: `Keel`,
            clipsCount: `{n} klippi`,
            totalSuffix: `kokku`,
            renderNote: `renderdus brauseris`,
            exportCta: `Ekspordi video`,
            guidesLink: `Juhendid`
        },
        upload: {
            dropHere: `Lohista klipid siia`,
            browse: `Vali failid`,
            hint: `MP4, MOV või WebM`,
            limitsNote: `Kuni 60 s ja 500 MB klipi kohta.`,
            errorTooLarge: `„{name}” ületab 500 MB piiri.`,
            errorTooLong: `„{name}” on pikem kui 60 sekundit.`,
            errorBadType: `„{name}” ei ole toetatud videotüüp.`,
            errorDecode: `„{name}” ei õnnestunud lugeda. Proovi teist faili.`
        },
        clips: {
            heading: `Sinu edetabel`,
            rank: `Koht`,
            captionPlaceholder: `Pealdis…`,
            remove: `Eemalda klipp`,
            shuffle: `Sega`,
            empty: `Laadi üles klipid, et alustada tagasiloendust.`,
            reorderHint: `Lohista esitusjärjekorra jaoks. Iga klipp säilitab oma koha.`,
            clearAll: `Tühjenda kõik`,
            clearConfirm: `Kustutada kõik klipid ja seaded? Seda ei saa tagasi võtta.`
        },
        title: {
            heading: `Pealkiri`,
            textLabel: `Pealkirja tekst`,
            textPlaceholder: `TOP 5 HETKE`,
            charCount: `{n}/80`,
            highlightHint: `Puuduta sõna selle esiletõstmiseks.`,
            highlightColor: `Esiletõstu värv`,
            font: `Font`,
            size: `Pealkirja suurus`,
            stroke: `Kontuuri laius`,
            strokeColor: `Kontuuri värv`,
            color: `Teksti värv`
        },
        list: {
            heading: `Pealdiste loend`,
            size: `Loendi suurus`,
            color: `Teksti värv`,
            activeColor: `Aktiivne värv`,
            position: `Loendi asukoht`,
            spacing: `Elementide vahe`,
            rainbow: `Vikerkaarenumbrid`,
            numberColor: `Numbrite värv`
        },
        layout: {
            heading: `Paigutus`,
            videoHeight: `Video kõrgus`,
            videoPosition: `Video asukoht`,
            background: `Taust`,
            watermark: `Vesimärgi tekst`,
            watermarkPlaceholder: `nt @sinukäepide (tühi = puudub)`,
            watermarkAlign: `Vesimärgi joondus`
        },
        preview: {
            heading: `Eelvaade`,
            play: `Esita`,
            pause: `Paus`,
            empty: `Sinu eelvaade ilmub siia.`
        },
        exportPanel: {
            heading: `Eksport`,
            button: `Ekspordi MP4`,
            resolution: `Eraldusvõime`,
            watermarkNote: ``,
            progressAudio: `Heli kodeerimine…`,
            progressVideo: `Video kodeerimine…`,
            progressFinalizing: `Lõpetamine…`,
            done: `Valmis! Allalaadimine peaks algama automaatselt.`,
            needClips: `Ekspordiks lisa vähemalt üks klipp.`,
            unsupported: `Sinu brauser ei saa videot eksportida`,
            unsupportedDetail: `Video eksport vajab WebCodecsi, mis on saadaval Chrome’is, Edge’is ja teistes Chromiumi-põhistes brauserites. Ekspordiks vaheta mõnele neist.`,
            muteAudio: `Eemalda heli`
        },
        cover: {
            heading: `Kaas / pisipilt`,
            add: `Lisa kaanepilt`,
            remove: `Eemalda kaas`,
            position: `Asukoht`,
            start: `Esimene kaader`,
            end: `Viimane kaader`,
            duration: `Kestus`,
            hint: `Kuvatakse esimeste või viimaste kaadritena — sobib tiitelkaardiks või pisipildiks.`
        },
        ads: {
            label: `Reklaam`
        },
        seo: {
            aboutHeading: `Tasuta edetabeli tagasiloenduse video tegija`,
            aboutBody: `rankter on brauseripõhine tööriist Top 5 ja Top 10 tagasiloenduse videote tegemiseks. Laadi üles klipid, lohista need soovitud järjekorda, lisa lööv esiletõstetud sõnadega pealkiri ja ekspordi vertikaalne 1080×1920 MP4, mis on valmis TikToki, Reelsi ja Shortsi jaoks. Kõik toimub sinu seadmes — klippe ei laadita kunagi serverisse.`,
            howHeading: `Kuidas teha Top 5 tagasiloenduse video`,
            steps: [`Laadi üles oma lühikesed klipid (MP4, MOV või WebM).`, `Lohista kaarte järjestamiseks või puuduta Sega juhusliku järjekorra jaoks.`, `Kirjuta pealkiri ja puuduta märksõnu nende esiletõstmiseks.`, `Lisa igale klipile pealdis ning kohanda fonte ja värve.`, `Klõpsa Ekspordi, et laadida alla valmis vertikaalne MP4.`],
            faqHeading: `Korduma kippuvad küsimused`,
            faqs: [{
                q: `Kas mu videod laaditakse kuhugi üles?`,
                a: `Ei. Kogu töötlus toimub kohalikult sinu brauseris WebCodecsiga. Su klipid ei lahku kunagi seadmest.`
            }, {
                q: `Millises vormingus video eksporditakse?`,
                a: `Vertikaalne 1080×1920 MP4 30 kaadrit sekundis, H.264 video ja AAC heliga — ideaalne TikToki, Instagram Reelsi ja YouTube Shortsi jaoks.`
            }, {
                q: `Milliseid brausereid toetatakse?`,
                a: `Iga Chromiumi-põhine brauser, millel on WebCodecs, näiteks Google Chrome või Microsoft Edge. Safari ja Firefox eksporti veel ei toeta.`
            }, {
                q: `Kas see on tasuta?`,
                a: `Jah. rankter on tasuta ja töötab täielikult sinu brauseris.`
            }]
        },
        footer: {
            privacy: `Sinu klipid ei lahku kunagi sinu seadmest — kogu stuudio töötab sinu brauseris.`,
            privacyPolicy: `Privaatsuspoliitika`,
            about: `Meist`,
            contact: `Kontakt`,
            changelog: `Uudised`,
            siteLinksLabel: `Sait`,
            madeWith: `Tehtud ❤-ga loojatele`,
            rights: `Kõik õigused kaitstud.`
        },
        landing: {
            cta: `Ava tasuta stuudio`
        }
    },
    lv: {
        meta: {
            title: `rankter — Atpakaļskaitīšanas video veidotājs ar rangu`,
            description: `Izveido Top 5 vai Top 10 atpakaļskaitīšanas video pārlūkā. Augšupielādē klipus, sakārto, pievieno virsrakstu un eksportē vertikālu 1080×1920 MP4. Bez maksas un privāti.`,
            ogTitle: `rankter — Veido atpakaļskaitīšanas video pārlūkā`,
            ogDescription: `Augšupielādē klipus, velc, lai tos sakārtotu, noformē virsrakstu un eksportē vertikālu MP4 ar iegultu tekstu. Bez maksas un pilnībā pārlūkā.`,
            keywords: `atpakaļskaitīšanas video veidotājs, top 5 video, top 10 video, ranga video, tiktok atpakaļskaitīšana, reels rīks`
        },
        header: {
            tagline: `Atpakaļskaitīšanas video veidotājs ar rangu`,
            languageLabel: `Valoda`,
            clipsCount: `{n} klipi`,
            totalSuffix: `kopā`,
            renderNote: `renderēšana pārlūkā`,
            exportCta: `Eksportēt video`,
            guidesLink: `Ceļveži`
        },
        upload: {
            dropHere: `Nomet klipus šeit`,
            browse: `Izvēlēties failus`,
            hint: `MP4, MOV vai WebM`,
            limitsNote: `Līdz 60 s un 500 MB uz klipu.`,
            errorTooLarge: `“{name}” pārsniedz 500 MB ierobežojumu.`,
            errorTooLong: `“{name}” ir garāks par 60 sekundēm.`,
            errorBadType: `“{name}” nav atbalstīts video tips.`,
            errorDecode: `Neizdevās nolasīt “{name}”. Izmēģini citu failu.`
        },
        clips: {
            heading: `Tavs rangs`,
            rank: `Vieta`,
            captionPlaceholder: `Paraksts…`,
            remove: `Noņemt klipu`,
            shuffle: `Sajaukt`,
            empty: `Augšupielādē klipus, lai sāktu atpakaļskaitīšanu.`,
            reorderHint: `Velc atskaņošanas secībai. Katrs klips saglabā savu vietu.`,
            clearAll: `Notīrīt visu`,
            clearConfirm: `Notīrīt visus klipus un iestatījumus? To nevar atsaukt.`
        },
        title: {
            heading: `Virsraksts`,
            textLabel: `Virsraksta teksts`,
            textPlaceholder: `TOP 5 MIRKĻI`,
            charCount: `{n}/80`,
            highlightHint: `Pieskaries vārdam, lai to izceltu.`,
            highlightColor: `Izcēluma krāsa`,
            font: `Fonts`,
            size: `Virsraksta izmērs`,
            stroke: `Kontūras platums`,
            strokeColor: `Kontūras krāsa`,
            color: `Teksta krāsa`
        },
        list: {
            heading: `Parakstu saraksts`,
            size: `Saraksta izmērs`,
            color: `Teksta krāsa`,
            activeColor: `Aktīvā krāsa`,
            position: `Saraksta pozīcija`,
            spacing: `Elementu atstarpe`,
            rainbow: `Varavīksnes numuri`,
            numberColor: `Numuru krāsa`
        },
        layout: {
            heading: `Izkārtojums`,
            videoHeight: `Video augstums`,
            videoPosition: `Video pozīcija`,
            background: `Fons`,
            watermark: `Ūdenszīmes teksts`,
            watermarkPlaceholder: `piem., @tavsvards (tukšs = nav)`,
            watermarkAlign: `Ūdenszīmes līdzinājums`
        },
        preview: {
            heading: `Priekšskatījums`,
            play: `Atskaņot`,
            pause: `Pauze`,
            empty: `Tavs priekšskatījums parādīsies šeit.`
        },
        exportPanel: {
            heading: `Eksports`,
            button: `Eksportēt MP4`,
            resolution: `Izšķirtspēja`,
            watermarkNote: ``,
            progressAudio: `Audio kodēšana…`,
            progressVideo: `Video kodēšana…`,
            progressFinalizing: `Pabeigšana…`,
            done: `Gatavs! Lejupielādei vajadzētu sākties automātiski.`,
            needClips: `Pievieno vismaz vienu klipu, lai eksportētu.`,
            unsupported: `Tavs pārlūks nevar eksportēt video`,
            unsupportedDetail: `Video eksportam nepieciešams WebCodecs, kas pieejams Chrome, Edge un citos Chromium balstītos pārlūkos. Lai eksportētu, pārslēdzies uz kādu no tiem.`,
            muteAudio: `Noņemt audio`
        },
        cover: {
            heading: `Vāks / sīktēls`,
            add: `Pievienot vāka attēlu`,
            remove: `Noņemt vāku`,
            position: `Pozīcija`,
            start: `Pirmais kadrs`,
            end: `Pēdējais kadrs`,
            duration: `Ilgums`,
            hint: `Rādīts kā pirmie vai pēdējie kadri — lielisks kā titullapa vai sīktēls.`
        },
        ads: {
            label: `Reklāma`
        },
        seo: {
            aboutHeading: `Bezmaksas atpakaļskaitīšanas video veidotājs`,
            aboutBody: `rankter ir pārlūkā balstīts rīks Top 5 un Top 10 atpakaļskaitīšanas video veidošanai. Augšupielādē klipus, velc tos vēlamajā secībā, pievieno spēcīgu virsrakstu ar izceltiem vārdiem un eksportē vertikālu 1080×1920 MP4, kas gatavs TikTok, Reels un Shorts. Viss notiek tavā ierīcē — klipi nekad netiek augšupielādēti serverī.`,
            howHeading: `Kā izveidot Top 5 atpakaļskaitīšanas video`,
            steps: [`Augšupielādē savus īsos klipus (MP4, MOV vai WebM).`, `Velc kartītes, lai tās sakārtotu, vai pieskaries Sajaukt nejaušai secībai.`, `Uzraksti virsrakstu un pieskaries atslēgvārdiem, lai tos izceltu.`, `Pievieno parakstu katram klipam un pielāgo fontus un krāsas.`, `Noklikšķini Eksportēt, lai lejupielādētu gatavo vertikālo MP4.`],
            faqHeading: `Biežāk uzdotie jautājumi`,
            faqs: [{
                q: `Vai mani video kaut kur tiek augšupielādēti?`,
                a: `Nē. Visa apstrāde notiek lokāli tavā pārlūkā, izmantojot WebCodecs. Tavi klipi nekad neatstāj ierīci.`
            }, {
                q: `Kādā formātā tiek eksportēts video?`,
                a: `Vertikāls 1080×1920 MP4 ar 30 kadriem/s, H.264 video un AAC audio — ideāls TikTok, Instagram Reels un YouTube Shorts.`
            }, {
                q: `Kuri pārlūki tiek atbalstīti?`,
                a: `Jebkurš Chromium balstīts pārlūks ar WebCodecs, piemēram, Google Chrome vai Microsoft Edge. Safari un Firefox eksportu vēl neatbalsta.`
            }, {
                q: `Vai tas ir bez maksas?`,
                a: `Jā. rankter ir bez maksas un darbojas pilnībā tavā pārlūkā.`
            }]
        },
        footer: {
            privacy: `Tavi klipi nekad neatstāj tavu ierīci — visa studija darbojas tavā pārlūkā.`,
            privacyPolicy: `Privātuma politika`,
            about: `Par mums`,
            contact: `Kontakti`,
            changelog: `Jaunumi`,
            siteLinksLabel: `Vietne`,
            madeWith: `Veidots ar ❤ radītājiem`,
            rights: `Visas tiesības aizsargātas.`
        },
        landing: {
            cta: `Atvērt bezmaksas studiju`
        }
    },
    lt: {
        meta: {
            title: `rankter — Atgalinės atskaitos vaizdo įrašų kūrėjas su reitingu`,
            description: `Sukurk Top 5 arba Top 10 atgalinės atskaitos vaizdo įrašą naršyklėje. Įkelk klipus, surikiuok, pridėk pavadinimą ir eksportuok vertikalų 1080×1920 MP4. Nemokamai ir privačiai.`,
            ogTitle: `rankter — Kurk atgalinės atskaitos vaizdo įrašus naršyklėje`,
            ogDescription: `Įkelk klipus, vilk, kad juos surikiuotum, apipavidalink pavadinimą ir eksportuok vertikalų MP4 su įrašytu tekstu. Nemokama ir visiškai naršyklėje.`,
            keywords: `atgalinės atskaitos vaizdo kūrėjas, top 5 vaizdo įrašas, top 10 vaizdo įrašas, reitingo vaizdo įrašas, tiktok atskaita, reels įrankis`
        },
        header: {
            tagline: `Atgalinės atskaitos vaizdo įrašų kūrėjas su reitingu`,
            languageLabel: `Kalba`,
            clipsCount: `{n} klipų`,
            totalSuffix: `iš viso`,
            renderNote: `atvaizdavimas naršyklėje`,
            exportCta: `Eksportuoti vaizdo įrašą`,
            guidesLink: `Gidai`
        },
        upload: {
            dropHere: `Vilk klipus čia`,
            browse: `Pasirinkti failus`,
            hint: `MP4, MOV arba WebM`,
            limitsNote: `Iki 60 s ir 500 MB vienam klipui.`,
            errorTooLarge: `„{name}“ viršija 500 MB ribą.`,
            errorTooLong: `„{name}“ ilgesnis nei 60 sekundžių.`,
            errorBadType: `„{name}“ nėra palaikomas vaizdo tipas.`,
            errorDecode: `Nepavyko nuskaityti „{name}“. Pabandyk kitą failą.`
        },
        clips: {
            heading: `Tavo reitingas`,
            rank: `Vieta`,
            captionPlaceholder: `Antraštė…`,
            remove: `Pašalinti klipą`,
            shuffle: `Sumaišyti`,
            empty: `Įkelk klipus, kad pradėtum atgalinę atskaitą.`,
            reorderHint: `Vilk atkūrimo tvarkai. Kiekvienas klipas išlaiko savo vietą.`,
            clearAll: `Išvalyti viską`,
            clearConfirm: `Išvalyti visus klipus ir nustatymus? To atšaukti negalima.`
        },
        title: {
            heading: `Pavadinimas`,
            textLabel: `Pavadinimo tekstas`,
            textPlaceholder: `TOP 5 AKIMIRKOS`,
            charCount: `{n}/80`,
            highlightHint: `Palieskite žodį, kad jį paryškintum.`,
            highlightColor: `Paryškinimo spalva`,
            font: `Šriftas`,
            size: `Pavadinimo dydis`,
            stroke: `Kontūro storis`,
            strokeColor: `Kontūro spalva`,
            color: `Teksto spalva`
        },
        list: {
            heading: `Antraščių sąrašas`,
            size: `Sąrašo dydis`,
            color: `Teksto spalva`,
            activeColor: `Aktyvi spalva`,
            position: `Sąrašo padėtis`,
            spacing: `Elementų tarpas`,
            rainbow: `Vaivorykštės numeriai`,
            numberColor: `Numerių spalva`
        },
        layout: {
            heading: `Išdėstymas`,
            videoHeight: `Vaizdo aukštis`,
            videoPosition: `Vaizdo padėtis`,
            background: `Fonas`,
            watermark: `Vandens ženklo tekstas`,
            watermarkPlaceholder: `pvz., @tavopseudonimas (tuščia = nėra)`,
            watermarkAlign: `Vandens ženklo lygiuotė`
        },
        preview: {
            heading: `Peržiūra`,
            play: `Groti`,
            pause: `Pauzė`,
            empty: `Tavo peržiūra atsiras čia.`
        },
        exportPanel: {
            heading: `Eksportas`,
            button: `Eksportuoti MP4`,
            resolution: `Raiška`,
            watermarkNote: ``,
            progressAudio: `Koduojamas garsas…`,
            progressVideo: `Koduojamas vaizdas…`,
            progressFinalizing: `Užbaigiama…`,
            done: `Atlikta! Atsisiuntimas turėtų prasidėti automatiškai.`,
            needClips: `Pridėk bent vieną klipą, kad eksportuotum.`,
            unsupported: `Tavo naršyklė negali eksportuoti vaizdo`,
            unsupportedDetail: `Vaizdo eksportui reikia WebCodecs, kuris pasiekiamas Chrome, Edge ir kitose Chromium pagrindu veikiančiose naršyklėse. Norėdamas eksportuoti, persijunk į vieną iš jų.`,
            muteAudio: `Pašalinti garsą`
        },
        cover: {
            heading: `Viršelis / miniatiūra`,
            add: `Pridėti viršelio vaizdą`,
            remove: `Pašalinti viršelį`,
            position: `Pozicija`,
            start: `Pirmas kadras`,
            end: `Paskutinis kadras`,
            duration: `Trukmė`,
            hint: `Rodoma kaip pirmieji ar paskutiniai kadrai — puiki kaip titulinė kortelė ar miniatiūra.`
        },
        ads: {
            label: `Reklama`
        },
        seo: {
            aboutHeading: `Nemokamas atgalinės atskaitos vaizdo įrašų kūrėjas`,
            aboutBody: `rankter yra naršyklėje veikiantis įrankis Top 5 ir Top 10 atgalinės atskaitos vaizdo įrašams kurti. Įkelk klipus, vilk juos norima tvarka, pridėk įtaigų pavadinimą su paryškintais žodžiais ir eksportuok vertikalų 1080×1920 MP4, paruoštą TikTok, Reels ir Shorts. Viskas vyksta tavo įrenginyje — klipai niekada neįkeliami į serverį.`,
            howHeading: `Kaip sukurti Top 5 atgalinės atskaitos vaizdo įrašą`,
            steps: [`Įkelk savo trumpus klipus (MP4, MOV arba WebM).`, `Vilk korteles, kad jas surikiuotum, arba palieski Sumaišyti atsitiktinei tvarkai.`, `Parašyk pavadinimą ir palieski raktinius žodžius, kad juos paryškintum.`, `Pridėk antraštę kiekvienam klipui ir pakoreguok šriftus bei spalvas.`, `Spustelėk Eksportuoti, kad atsisiųstum baigtą vertikalų MP4.`],
            faqHeading: `Dažniausiai užduodami klausimai`,
            faqs: [{
                q: `Ar mano vaizdo įrašai kur nors įkeliami?`,
                a: `Ne. Visas apdorojimas vyksta vietoje tavo naršyklėje naudojant WebCodecs. Tavo klipai niekada nepalieka įrenginio.`
            }, {
                q: `Kokiu formatu eksportuojamas vaizdo įrašas?`,
                a: `Vertikalus 1080×1920 MP4, 30 kadrų/s, su H.264 vaizdu ir AAC garsu — puikiai tinka TikTok, Instagram Reels ir YouTube Shorts.`
            }, {
                q: `Kokios naršyklės palaikomos?`,
                a: `Bet kuri Chromium pagrindu veikianti naršyklė su WebCodecs, pvz., Google Chrome ar Microsoft Edge. Safari ir Firefox eksporto dar nepalaiko.`
            }, {
                q: `Ar tai nemokama?`,
                a: `Taip. rankter yra nemokamas ir veikia visiškai tavo naršyklėje.`
            }]
        },
        footer: {
            privacy: `Tavo klipai niekada nepalieka tavo įrenginio — visa studija veikia tavo naršyklėje.`,
            privacyPolicy: `Privatumo politika`,
            about: `Apie mus`,
            contact: `Kontaktai`,
            changelog: `Naujienos`,
            siteLinksLabel: `Svetainė`,
            madeWith: `Sukurta su ❤ kūrėjams`,
            rights: `Visos teisės saugomos.`
        },
        landing: {
            cta: `Atidaryti nemokamą studiją`
        }
    }
};

function Pi(e) {
    return Ni[e] ? ? Ni.en
}

function Fi(e, t) {
    return t ? e.replace(/\{(\w+)\}/g, (e, n) => n in t ? String(t[n]) : `{${n}}`) : e
}

function Ii(e) {
    return wi.includes(e)
}

function Li() {
    if (typeof navigator > `u`) return null;
    let e = [navigator.language, ...navigator.languages ? ? []];
    for (let t of e) {
        let e = t.toLowerCase().split(`-`)[0];
        if (Ii(e)) return e
    }
    return null
}

function Ri(e, t = ``) {
    let n = t.replace(/^\/+/, ``).replace(/\/+$/, ``),
        r = `${e===`en`?``:`/${e}`}${n?`/${n}`:``}`;
    return r ? r.endsWith(`/`) ? r : `${r}/` : `/`
}
var zi = (0, b.createContext)(null);

function Bi({
    lang: e,
    children: t
}) {
    let n = (0, b.useMemo)(() => ({
        lang: e,
        dict: Pi(e),
        t: (e, t) => Fi(e, t)
    }), [e]);
    return (0, y.jsx)(zi.Provider, {
        value: n,
        children: t
    })
}

function Vi() {
    let e = (0, b.useContext)(zi);
    if (!e) throw Error(`useI18n must be used within I18nProvider`);
    return e
}
var Hi = [`ranking-video-maker`, `tiktok-countdown-video-maker`, `youtube-shorts-countdown-maker`, `top-10-video-maker`, `reels-countdown-maker`, `how-to-make-a-top-5-video`],
    Ui = {
        en: {
            "ranking-video-maker": {
                title: `Ranking Video Maker — Top 5 & Top 10 | rankter`,
                description: `Free ranking video maker in your browser. Rank your clips into a Top 5 or Top 10, add a bold title, and export a vertical 1080×1920 MP4 for TikTok, Reels & Shorts.`,
                h1: `Ranking Video Maker`,
                lead: `Rank your clips and turn them into a share-worthy Top 5 or Top 10 video — vertical, captioned, and exported right in your browser.`,
                body: `Creators call it a ranking video: your clips ordered from best to worst (or worst to best) with a numbered list on screen. rankter lets you set each clip’s rank, shuffle the reveal order for suspense, and export a vertical MP4 — no app, no signup, and nothing uploaded.`,
                body2: `The format works because it turns passive watching into a question — “what’s number one?” — that keeps viewers to the last second. A good ranking video counts down rather than up, so the payoff lands at the end, and pairs each clip with a short caption that tells people why it earned its spot. rankter handles the numbering and the reveal animation for you, so you can focus on picking the right clips and the right order.`,
                faqs: [{
                    q: `What is a ranking video?`,
                    a: `A short video that orders several clips into a numbered list — a Top 5 or Top 10 — with the rank shown on screen. The suspense of the countdown is what makes the format so re-watchable.`
                }, {
                    q: `How many clips should a ranking video have?`,
                    a: `Top 5 and Top 10 are the most popular formats, but there’s no fixed limit — add as many clips as your list needs, from a quick Top 3 to a longer countdown, and the numbering adjusts automatically.`
                }, {
                    q: `Should I count up or count down?`,
                    a: `Counting down to #1 keeps the best clip for last and holds attention longer. rankter lets you set each clip’s rank and reveal them in whatever order builds the most suspense.`
                }, {
                    q: `Are my clips uploaded anywhere?`,
                    a: `No. Everything is processed locally in your browser with WebCodecs — your footage never leaves your device.`
                }]
            },
            "tiktok-countdown-video-maker": {
                title: `TikTok Ranking Video Maker — rankter`,
                description: `Make a ranking TikTok video free in your browser. Upload clips, order your Top 5 or Top 10, add a bold title, and export a vertical 1080×1920 MP4.`,
                h1: `TikTok Ranking Video Maker`,
                lead: `Build a scroll-stopping ranking video for TikTok in minutes — no app, no signup, and your clips are never uploaded.`,
                body: `Ranking videos are one of the most re-watchable TikTok formats. rankter renders yours as a crisp 9:16 MP4 with a bold title and a numbered list that reveals as each clip plays, so viewers stay for the #1 — and nothing is uploaded to a server.`,
                body2: `TikTok rewards watch time, and a countdown is built to earn it: the numbered list gives viewers a reason to stay until the reveal. Lead with a strong #5 or #10 so the first second hooks, keep each clip short and punchy, and let the caption spell out the ranking. rankter exports a clean 1080×1920 file with no TikTok logo baked in, so you can add trending sounds and text natively in the app after posting.`,
                faqs: [{
                    q: `What size should a TikTok ranking video be?`,
                    a: `Vertical 1080×1920 (9:16) — exactly what rankter exports, so it fills the screen with no black bars or cropping.`
                }, {
                    q: `Does rankter add a TikTok watermark?`,
                    a: `No. The export is a clean MP4 with no TikTok branding and no forced rankter watermark. You can add your own optional watermark text if you want one.`
                }, {
                    q: `How long should the video be?`,
                    a: `Keep it under 60 seconds. A Top 5 with a few seconds per clip is ideal — long enough for the countdown, short enough to hold attention.`
                }, {
                    q: `Can I add trending sounds?`,
                    a: `Export from rankter, then add TikTok’s trending audio in the app when you upload — that keeps your clip eligible for the sound’s feed.`
                }]
            },
            "youtube-shorts-countdown-maker": {
                title: `YouTube Shorts Ranking Video Maker — rankter`,
                description: `Make a ranking YouTube Shorts video free in your browser. Upload clips, rank your Top 5 or Top 10, add a bold title, and export a vertical 1080×1920 MP4.`,
                h1: `YouTube Shorts Ranking Video Maker`,
                lead: `Build a Top 5 or Top 10 ranking Short in minutes — vertical 9:16, bold captions, and a fast in-browser export, with your clips never leaving your device.`,
                body: `YouTube Shorts are vertical videos up to three minutes, and ranking videos are some of the most binge-worthy. rankter turns your clips into a Top 5 or Top 10 Short at 1080×1920 with captions revealing in your chosen order — ready to upload straight to Shorts, free and private.`,
                body2: `Shorts favours videos that hold viewers to the end and loop cleanly, and a countdown does both — the “what’s #1?” hook carries attention right to the final clip. Put your most eye-catching moment first so the thumbnail-less feed stops the scroll, keep the pace tight (Shorts allow up to three minutes, but shorter countdowns hold attention better), and add #Shorts to the title or description so YouTube slots it into the Shorts shelf.`,
                faqs: [{
                    q: `What are the requirements for a YouTube Short?`,
                    a: `A vertical video up to three minutes long. rankter exports 1080×1920 at 30fps, which fits the Shorts player exactly. Each source clip you upload can be up to about 60 seconds; the finished Short can be longer.`
                }, {
                    q: `Do I need to add #Shorts?`,
                    a: `It helps YouTube classify the video as a Short. Add “#Shorts” to the title or description when you upload.`
                }, {
                    q: `Can I use my own music?`,
                    a: `Yes — the audio from your clips is kept in the export. You can also mute clips in rankter and add music inside YouTube after uploading.`
                }, {
                    q: `Is it free?`,
                    a: `Yes. rankter is free with no forced watermark — you can add your own optional watermark text.`
                }]
            },
            "top-10-video-maker": {
                title: `Top 10 Video Maker — Ranking | rankter`,
                description: `Create a Top 10 ranking video online. Rank clips, style a title, and export a vertical MP4 for TikTok, Reels and Shorts — 100% in your browser.`,
                h1: `Top 10 Video Maker`,
                lead: `Turn ten clips into a polished Top 10 ranking with numbered captions and a bold title, rendered right in your browser.`,
                body: `A Top 10 keeps viewers watching to the very end — exactly what short-video algorithms favour. rankter numbers every clip and reveals the captions one by one in the order you choose, then exports a vertical MP4 you can post to any platform.`,
                body2: `Ten items is the sweet spot for a countdown: long enough to build real anticipation, short enough to stay under a minute if you keep each clip tight. Drag the cards to set the order, write a one-line caption for each rank so viewers know why it placed, and use the highlight colour on your title to make the “Top 10” pop. The numbered list fills in automatically as the video plays.`,
                faqs: [{
                    q: `How many clips do I need for a Top 10?`,
                    a: `As many as your Top 10 needs. rankter doesn’t cap the clip count, so you can build a full Top 10 or a shorter list, and the numbering adjusts automatically.`
                }, {
                    q: `Do the rank numbers appear automatically?`,
                    a: `Yes. rankter draws the numbered list on screen and reveals each entry as its clip plays — you don’t add the numbers by hand.`
                }, {
                    q: `Where can I post a Top 10 video?`,
                    a: `Anywhere that takes vertical video: TikTok, Instagram Reels and YouTube Shorts. The export is a standard 1080×1920 MP4.`
                }, {
                    q: `Are my clips private?`,
                    a: `Completely. All rendering happens in your browser with WebCodecs — nothing is uploaded to any server.`
                }]
            },
            "reels-countdown-maker": {
                title: `Instagram Reels Ranking Maker — rankter`,
                description: `Make a ranking video for Instagram Reels. Upload clips, rank them Top 5 or Top 10, add captions, and export a vertical 1080×1920 MP4 free.`,
                h1: `Instagram Reels Ranking Maker`,
                lead: `Create a ranking video sized perfectly for Reels — vertical 9:16, bold overlays, and a fast in-browser export.`,
                body: `Instagram Reels is built for vertical 9:16 video, and ranking videos are a proven format for saves and shares. Rank your clips and rankter burns in a clean title and a numbered list that fills in as the video plays, then exports an MP4 you can post straight to Reels.`,
                body2: `On Reels, saves and shares matter as much as views, and a good countdown earns both — people save a Top 10 to come back to and tag friends to argue about #1. Keep the title short so it clears Instagram’s interface, leave a little breathing room at the bottom for the caption and audio credit, and lead with your strongest clip so the Reel hooks in the first loop.`,
                faqs: [{
                    q: `What’s the best size for an Instagram Reel?`,
                    a: `Vertical 1080×1920 (9:16). rankter exports exactly that, so your ranking video fills the Reels player without cropping.`
                }, {
                    q: `How do I keep text clear of the Reels buttons?`,
                    a: `Instagram overlays its buttons on the right and caption along the bottom. rankter’s title sits up top and the list is centred, so both stay readable — keep your title to one line to be safe.`
                }, {
                    q: `Can I post the export straight to Reels?`,
                    a: `Yes. Save the MP4 to your phone or camera roll and upload it in the Instagram app as a Reel.`
                }, {
                    q: `Is my footage kept private?`,
                    a: `Yes. rankter processes everything locally in your browser — your clips are never uploaded.`
                }]
            },
            "how-to-make-a-top-5-video": {
                title: `How to Make a Top 5 Ranking Video — rankter`,
                description: `Step by step: make a Top 5 ranking video in your browser. Upload clips, drag to rank, add a title, and export a vertical MP4 for TikTok and Reels.`,
                h1: `How to Make a Top 5 Ranking Video`,
                lead: `A quick guide to building a ranked Top 5 video — then open the free studio and make your own.`,
                body: `Making a Top 5 used to mean a desktop editor and hours of work. With rankter you upload five clips, rank them, add a title and export — the numbered list and the reveal animation are handled for you, and everything runs locally so your footage never leaves your device.`,
                body2: `The whole process takes a few minutes and no editing experience. Start by gathering five short clips that clearly belong in the same category, then decide the order — the weakest at #5, the best saved for #1. Write a caption for each so viewers understand the ranking, pick a bold title font, and export. The steps below walk through it, and the free studio opens in one click.`,
                faqs: [{
                    q: `How long does it take to make a Top 5 video?`,
                    a: `A few minutes. Once your five clips are ready, ranking them, adding captions and exporting is a matter of drag, type and click.`
                }, {
                    q: `Do I need video-editing skills?`,
                    a: `No. rankter handles the numbering, layout and reveal animation — you just choose the clips and the order.`
                }, {
                    q: `What do I need to get started?`,
                    a: `A Chromium-based browser (Chrome or Edge) with WebCodecs and five short clips in MP4, MOV or WebM.`
                }, {
                    q: `What makes a good Top 5?`,
                    a: `A clear theme, an honest order, and a strong #1. Save your best clip for last so the countdown pays off.`
                }]
            }
        },
        es: {
            "ranking-video-maker": {
                title: `Creador de vídeos de ranking — Top 5 y Top 10 | rankter`,
                description: `Creador de vídeos de ranking gratis en tu navegador. Ordena tus clips en un Top 5 o Top 10, añade un título y exporta un MP4 vertical 1080×1920 para TikTok, Reels y Shorts.`,
                h1: `Creador de vídeos de ranking`,
                lead: `Ordena tus clips y conviértelos en un Top 5 o Top 10 para compartir: vertical, con textos y exportado en tu navegador.`,
                body: `Los creadores lo llaman vídeo de ranking: tus clips ordenados de mejor a peor (o al revés) con una lista numerada en pantalla. rankter te deja fijar el puesto de cada clip, mezclar el orden de aparición para dar suspense y exportar un MP4 vertical: sin app, sin registro y sin subir nada.`,
                body2: `El formato funciona porque convierte el visionado pasivo en una pregunta —"¿cuál es el número uno?"— que retiene al espectador hasta el último segundo. Un buen vídeo de ranking cuenta hacia atrás en vez de hacia delante, así el clímax llega al final, y acompaña cada clip con un texto breve que explica por qué merece su puesto. rankter se encarga de la numeración y de la animación de aparición, para que tú te centres en elegir los clips y el orden adecuados.`,
                faqs: [{
                    q: `¿Qué es un vídeo de ranking?`,
                    a: `Un vídeo corto que ordena varios clips en una lista numerada —un Top 5 o Top 10— con el puesto en pantalla. El suspense de la cuenta atrás es lo que hace que el formato se vuelva a ver una y otra vez.`
                }, {
                    q: `¿Cuántos clips debe tener un vídeo de ranking?`,
                    a: `El Top 5 y el Top 10 son los formatos más populares, pero no hay un límite fijo: añade tantos clips como necesite tu lista, desde un Top 3 rápido hasta una cuenta atrás más larga, y la numeración se ajusta sola.`
                }, {
                    q: `¿Cuento hacia arriba o hacia abajo?`,
                    a: `Contar hacia atrás hasta el #1 deja el mejor clip para el final y mantiene la atención más tiempo. rankter te deja fijar el puesto de cada clip y revelarlos en el orden que genere más suspense.`
                }, {
                    q: `¿Se suben mis clips a algún sitio?`,
                    a: `No. Todo se procesa localmente en tu navegador con WebCodecs; tu material nunca sale de tu dispositivo.`
                }]
            },
            "tiktok-countdown-video-maker": {
                title: `Creador de vídeos de cuenta atrás para TikTok — rankter`,
                description: `Crea gratis un vídeo de cuenta atrás para TikTok en tu navegador. Sube clips, ordena tu Top 5 o Top 10, añade un título y exporta un MP4 vertical 1080×1920.`,
                h1: `Creador de vídeos de cuenta atrás para TikTok`,
                lead: `Crea una cuenta atrás con ranking para TikTok en minutos: sin app, sin registro y tus clips nunca se suben.`,
                body: `Las cuentas atrás con ranking son de los formatos más rebobinables en TikTok. rankter genera la tuya como un MP4 9:16 nítido con un título llamativo y una lista numerada que aparece al reproducirse cada clip, para que se queden hasta el #1, sin subir nada a un servidor.`,
                body2: `TikTok premia el tiempo de visionado, y una cuenta atrás está hecha para ganarlo: la lista numerada da al espectador un motivo para quedarse hasta la revelación. Empieza con un #5 o #10 potente para enganchar en el primer segundo, mantén cada clip corto y directo, y deja que el texto explique el ranking. rankter exporta un archivo 1080×1920 limpio, sin logo de TikTok incrustado, para que añadas sonidos de tendencia y texto en la propia app tras publicar.`,
                faqs: [{
                    q: `¿Qué tamaño debe tener un vídeo de ranking para TikTok?`,
                    a: `Vertical 1080×1920 (9:16), justo lo que exporta rankter, así llena la pantalla sin barras negras ni recortes.`
                }, {
                    q: `¿rankter añade una marca de agua de TikTok?`,
                    a: `No. La exportación es un MP4 limpio, sin marca de TikTok ni marca de agua obligatoria de rankter. Puedes añadir tu propio texto de marca de agua si quieres.`
                }, {
                    q: `¿Cuánto debe durar el vídeo?`,
                    a: `Menos de 60 segundos. Un Top 5 con unos segundos por clip es ideal: suficiente para la cuenta atrás y lo bastante corto para mantener la atención.`
                }, {
                    q: `¿Puedo añadir sonidos de tendencia?`,
                    a: `Exporta desde rankter y luego añade el audio de tendencia de TikTok en la app al subir el vídeo; así tu clip sigue apareciendo en el feed de ese sonido.`
                }]
            },
            "youtube-shorts-countdown-maker": {
                title: `Creador de vídeos de cuenta atrás para YouTube Shorts — rankter`,
                description: `Crea gratis una cuenta atrás para YouTube Shorts en tu navegador. Sube clips, ordena tu Top 5 o Top 10 y exporta un MP4 vertical 1080×1920.`,
                h1: `Creador de vídeos de cuenta atrás para YouTube Shorts`,
                lead: `Crea un Short de cuenta atrás Top 5 o Top 10 en minutos: vertical 9:16, textos llamativos y exportación rápida en el navegador, sin que tus clips salgan del dispositivo.`,
                body: `YouTube Shorts admite vídeos verticales de hasta tres minutos, y las cuentas atrás con ranking son de las más adictivas. rankter convierte tus clips en un Short Top 5 o Top 10 a 1080×1920 con textos que aparecen en el orden que elijas, listo para subir a Shorts, gratis y privado.`,
                body2: `Shorts favorece los vídeos que retienen al espectador hasta el final y se repiten sin cortes, y una cuenta atrás hace ambas cosas: el gancho de "¿cuál es el #1?" lleva la atención hasta el último clip. Pon tu momento más llamativo al principio para frenar el scroll en un feed sin miniatura, mantén un ritmo ágil (Shorts admite hasta tres minutos, pero las cuentas atrás más cortas retienen mejor la atención) y añade #Shorts al título o la descripción para que YouTube lo coloque en la estantería de Shorts.`,
                faqs: [{
                    q: `¿Qué requisitos tiene un YouTube Short?`,
                    a: `Un vídeo vertical de hasta tres minutos. rankter exporta 1080×1920 a 30 fps, que encaja exactamente en el reproductor de Shorts. Cada clip de origen que subes puede durar hasta unos 60 segundos; el Short final puede ser más largo.`
                }, {
                    q: `¿Necesito añadir #Shorts?`,
                    a: `Ayuda a que YouTube clasifique el vídeo como Short. Añade "#Shorts" en el título o la descripción al subirlo.`
                }, {
                    q: `¿Puedo usar mi propia música?`,
                    a: `Sí: el audio de tus clips se conserva en la exportación. También puedes silenciar clips en rankter y añadir música dentro de YouTube tras subirlo.`
                }, {
                    q: `¿Es gratis?`,
                    a: `Sí. rankter es gratis y sin marca de agua obligatoria: puedes añadir tu propio texto de marca de agua.`
                }]
            },
            "top-10-video-maker": {
                title: `Creador de vídeos Top 10 — Cuenta atrás | rankter`,
                description: `Crea un vídeo de cuenta atrás Top 10 online. Ordena clips, dale estilo a un título y exporta un MP4 vertical para TikTok, Reels y Shorts, todo en tu navegador.`,
                h1: `Creador de vídeos Top 10`,
                lead: `Convierte diez clips en un Top 10 pulido con textos numerados y un título llamativo, renderizado en tu navegador.`,
                body: `Un Top 10 mantiene a la audiencia hasta el final, justo lo que premian los algoritmos de vídeo corto. rankter numera cada clip y revela los textos uno a uno en el orden que elijas, y luego exporta un MP4 vertical que puedes publicar en cualquier plataforma.`,
                body2: `Diez elementos son el punto ideal para una cuenta atrás: suficientes para crear verdadera expectación y lo bastante pocos para quedar por debajo del minuto si ajustas cada clip. Arrastra las tarjetas para fijar el orden, escribe un texto de una línea para cada puesto para que el espectador sepa por qué está ahí, y usa el color de resalte en el título para que el "Top 10" destaque. La lista numerada se completa sola mientras se reproduce el vídeo.`,
                faqs: [{
                    q: `¿Cuántos clips necesito para un Top 10?`,
                    a: `Los que necesite tu Top 10. rankter no limita el número de clips, así que puedes crear un Top 10 completo o una lista más corta, y la numeración se ajusta sola.`
                }, {
                    q: `¿Los números de puesto aparecen automáticamente?`,
                    a: `Sí. rankter dibuja la lista numerada en pantalla y revela cada entrada cuando se reproduce su clip; no añades los números a mano.`
                }, {
                    q: `¿Dónde puedo publicar un vídeo Top 10?`,
                    a: `En cualquier sitio que admita vídeo vertical: TikTok, Instagram Reels y YouTube Shorts. La exportación es un MP4 estándar de 1080×1920.`
                }, {
                    q: `¿Mis clips son privados?`,
                    a: `Totalmente. Todo el renderizado ocurre en tu navegador con WebCodecs; no se sube nada a ningún servidor.`
                }]
            },
            "reels-countdown-maker": {
                title: `Creador de cuenta atrás para Instagram Reels — rankter`,
                description: `Crea un vídeo de cuenta atrás para Instagram Reels. Sube clips, ordénalos Top 5 o Top 10, añade textos y exporta gratis un MP4 vertical 1080×1920.`,
                h1: `Creador de cuenta atrás para Instagram Reels`,
                lead: `Crea una cuenta atrás con ranking a la medida de Reels: vertical 9:16, textos llamativos y exportación rápida en el navegador.`,
                body: `Instagram Reels está hecho para el vídeo vertical 9:16, y las cuentas atrás con ranking consiguen guardados y veces compartido. Ordena tus clips y rankter incrusta un título limpio y una lista numerada que se completa al reproducirse, y exporta un MP4 listo para Reels.`,
                body2: `En Reels, los guardados y las veces compartido importan tanto como las visualizaciones, y una buena cuenta atrás consigue ambos: la gente guarda un Top 10 para volver a verlo y etiqueta a amigos para discutir el #1. Mantén el título corto para que no choque con la interfaz de Instagram, deja un poco de espacio abajo para el pie y el crédito del audio, y empieza con tu mejor clip para que el Reel enganche en el primer bucle.`,
                faqs: [{
                    q: `¿Cuál es el mejor tamaño para un Reel de Instagram?`,
                    a: `Vertical 1080×1920 (9:16). rankter exporta justo eso, así tu vídeo de ranking llena el reproductor de Reels sin recortes.`
                }, {
                    q: `¿Cómo evito que el texto choque con los botones de Reels?`,
                    a: `Instagram superpone sus botones a la derecha y el pie abajo. El título de rankter va arriba y la lista va centrada, así ambos se leen bien; deja el título en una línea para mayor seguridad.`
                }, {
                    q: `¿Puedo publicar la exportación directamente en Reels?`,
                    a: `Sí. Guarda el MP4 en tu teléfono o carrete y súbelo en la app de Instagram como Reel.`
                }, {
                    q: `¿Mi material se mantiene privado?`,
                    a: `Sí. rankter procesa todo localmente en tu navegador; tus clips nunca se suben.`
                }]
            },
            "how-to-make-a-top-5-video": {
                title: `Cómo hacer un vídeo de cuenta atrás Top 5 — rankter`,
                description: `Paso a paso: haz un vídeo de cuenta atrás Top 5 en tu navegador. Sube clips, arrastra para ordenar, añade un título y exporta un MP4 vertical.`,
                h1: `Cómo hacer un vídeo de cuenta atrás Top 5`,
                lead: `Una guía rápida para crear un Top 5 con ranking, y luego abre el estudio gratuito y créalo tú.`,
                body: `Hacer un Top 5 solía requerir un editor de escritorio y horas de trabajo. Con rankter subes cinco clips, los ordenas, añades un título y exportas: la lista numerada y la animación se hacen solas, y todo funciona localmente para que tu material nunca salga del dispositivo.`,
                body2: `Todo el proceso lleva unos minutos y no requiere experiencia de edición. Empieza reuniendo cinco clips cortos que claramente pertenezcan a la misma categoría, y luego decide el orden: el más flojo en el #5, el mejor reservado para el #1. Escribe un texto para cada uno para que el espectador entienda el ranking, elige una tipografía de título llamativa y exporta. Los pasos de abajo lo explican, y el estudio gratuito se abre con un clic.`,
                faqs: [{
                    q: `¿Cuánto se tarda en hacer un vídeo Top 5?`,
                    a: `Unos minutos. Con tus cinco clips listos, ordenarlos, añadir textos y exportar es cuestión de arrastrar, escribir y hacer clic.`
                }, {
                    q: `¿Necesito saber editar vídeo?`,
                    a: `No. rankter se encarga de la numeración, la disposición y la animación de aparición; tú solo eliges los clips y el orden.`
                }, {
                    q: `¿Qué necesito para empezar?`,
                    a: `Un navegador basado en Chromium (Chrome o Edge) con WebCodecs y cinco clips cortos en MP4, MOV o WebM.`
                }, {
                    q: `¿Qué hace bueno a un Top 5?`,
                    a: `Un tema claro, un orden honesto y un #1 potente. Reserva tu mejor clip para el final para que la cuenta atrás merezca la pena.`
                }]
            }
        },
        pt: {
            "ranking-video-maker": {
                title: `Criador de vídeo de ranking — Top 5 e Top 10 | rankter`,
                description: `Criador de vídeo de ranking grátis no navegador. Ordene seus clipes num Top 5 ou Top 10, adicione um título e exporte um MP4 vertical 1080×1920 para TikTok, Reels e Shorts.`,
                h1: `Criador de vídeo de ranking`,
                lead: `Ordene seus clipes e transforme-os num Top 5 ou Top 10 pronto para compartilhar: vertical, com legendas e exportado no navegador.`,
                body: `Os criadores chamam de vídeo de ranking: seus clipes ordenados do melhor ao pior (ou o contrário) com uma lista numerada na tela. O rankter deixa você definir a posição de cada clipe, embaralhar a ordem de exibição para dar suspense e exportar um MP4 vertical — sem app, sem cadastro e sem enviar nada.`,
                body2: `O formato funciona porque transforma o assistir passivo numa pergunta —"qual é o número um?"— que segura o espectador até o último segundo. Um bom vídeo de ranking conta de trás para frente em vez de para frente, então o clímax chega no fim, e acompanha cada clipe com uma legenda curta que diz por que ele merece a posição. O rankter cuida da numeração e da animação de revelação, para você focar em escolher os clipes e a ordem certos.`,
                faqs: [{
                    q: `O que é um vídeo de ranking?`,
                    a: `Um vídeo curto que ordena vários clipes numa lista numerada —um Top 5 ou Top 10— com a posição na tela. O suspense da contagem regressiva é o que torna o formato tão reassistível.`
                }, {
                    q: `Quantos clipes um vídeo de ranking deve ter?`,
                    a: `Top 5 e Top 10 são os formatos mais populares, mas não há limite fixo: adicione quantos clipes sua lista precisar, de um Top 3 rápido a uma contagem mais longa, e a numeração se ajusta sozinha.`
                }, {
                    q: `Devo contar para cima ou para baixo?`,
                    a: `Contar de trás para frente até o #1 deixa o melhor clipe para o fim e prende a atenção por mais tempo. O rankter deixa você definir a posição de cada clipe e revelá-los na ordem que gerar mais suspense.`
                }, {
                    q: `Meus clipes são enviados para algum lugar?`,
                    a: `Não. Tudo é processado localmente no seu navegador com WebCodecs; seu material nunca sai do dispositivo.`
                }]
            },
            "tiktok-countdown-video-maker": {
                title: `Criador de vídeo de contagem regressiva para TikTok — rankter`,
                description: `Crie grátis um vídeo de contagem regressiva para TikTok no navegador. Envie clipes, ordene seu Top 5 ou Top 10 e exporte um MP4 vertical 1080×1920.`,
                h1: `Criador de vídeo de contagem regressiva para TikTok`,
                lead: `Monte uma contagem regressiva com ranking para o TikTok em minutos: sem app, sem cadastro e seus clipes nunca são enviados.`,
                body: `Contagens regressivas com ranking são um dos formatos mais reassistíveis do TikTok. O rankter gera a sua como um MP4 9:16 nítido com um título marcante e uma lista numerada que aparece conforme cada clipe toca, prendendo até o #1, sem enviar nada a um servidor.`,
                body2: `O TikTok premia o tempo de exibição, e uma contagem regressiva foi feita para conquistá-lo: a lista numerada dá ao espectador um motivo para ficar até a revelação. Comece com um #5 ou #10 forte para fisgar no primeiro segundo, mantenha cada clipe curto e direto, e deixe a legenda explicar o ranking. O rankter exporta um arquivo 1080×1920 limpo, sem logo do TikTok embutido, para você adicionar sons em alta e texto no próprio app depois de postar.`,
                faqs: [{
                    q: `Qual deve ser o tamanho de um vídeo de ranking para TikTok?`,
                    a: `Vertical 1080×1920 (9:16), exatamente o que o rankter exporta, então preenche a tela sem barras pretas ou cortes.`
                }, {
                    q: `O rankter adiciona uma marca d’água do TikTok?`,
                    a: `Não. A exportação é um MP4 limpo, sem marca do TikTok e sem marca d’água obrigatória do rankter. Você pode adicionar seu próprio texto de marca d’água, se quiser.`
                }, {
                    q: `Quanto tempo o vídeo deve ter?`,
                    a: `Menos de 60 segundos. Um Top 5 com alguns segundos por clipe é ideal: suficiente para a contagem e curto o bastante para prender a atenção.`
                }, {
                    q: `Posso adicionar sons em alta?`,
                    a: `Exporte do rankter e depois adicione o áudio em alta do TikTok no app ao subir o vídeo; assim seu clipe continua elegível para o feed daquele som.`
                }]
            },
            "youtube-shorts-countdown-maker": {
                title: `Criador de vídeo de contagem regressiva para YouTube Shorts — rankter`,
                description: `Crie grátis uma contagem regressiva para YouTube Shorts no navegador. Envie clipes, ordene seu Top 5 ou Top 10 e exporte um MP4 vertical 1080×1920.`,
                h1: `Criador de vídeo de contagem regressiva para YouTube Shorts`,
                lead: `Monte um Short de contagem regressiva Top 5 ou Top 10 em minutos: vertical 9:16, legendas marcantes e exportação rápida no navegador, sem que seus clipes saiam do dispositivo.`,
                body: `O YouTube Shorts aceita vídeos verticais de até três minutos, e contagens com ranking estão entre as mais viciantes. O rankter transforma seus clipes num Short Top 5 ou Top 10 a 1080×1920 com legendas surgindo na ordem escolhida, pronto para publicar no Shorts, grátis e privado.`,
                body2: `O Shorts favorece vídeos que seguram o espectador até o fim e repetem sem cortes, e uma contagem regressiva faz as duas coisas: o gancho "qual é o #1?" leva a atenção até o último clipe. Coloque seu momento mais chamativo no começo para frear a rolagem num feed sem miniatura, mantenha um ritmo ágil (o Shorts aceita até três minutos, mas contagens mais curtas prendem melhor a atenção) e adicione #Shorts ao título ou à descrição para o YouTube colocá-lo na prateleira de Shorts.`,
                faqs: [{
                    q: `Quais são os requisitos de um YouTube Short?`,
                    a: `Um vídeo vertical de até três minutos. O rankter exporta 1080×1920 a 30 fps, que encaixa exatamente no player de Shorts. Cada clipe de origem que você envia pode ter até cerca de 60 segundos; o Short final pode ser mais longo.`
                }, {
                    q: `Preciso adicionar #Shorts?`,
                    a: `Ajuda o YouTube a classificar o vídeo como Short. Adicione "#Shorts" no título ou na descrição ao subir.`
                }, {
                    q: `Posso usar minha própria música?`,
                    a: `Sim: o áudio dos seus clipes é mantido na exportação. Você também pode silenciar clipes no rankter e adicionar música dentro do YouTube após subir.`
                }, {
                    q: `É grátis?`,
                    a: `Sim. O rankter é grátis e sem marca d’água obrigatória — você pode adicionar seu próprio texto de marca d’água.`
                }]
            },
            "top-10-video-maker": {
                title: `Criador de vídeo Top 10 — Contagem regressiva | rankter`,
                description: `Crie um vídeo de contagem regressiva Top 10 online. Ordene clipes, estilize um título e exporte um MP4 vertical para TikTok, Reels e Shorts no navegador.`,
                h1: `Criador de vídeo Top 10`,
                lead: `Transforme dez clipes em um Top 10 caprichado com legendas numeradas e um título marcante, renderizado no navegador.`,
                body: `Um Top 10 segura a audiência até o fim — justo o que os algoritmos de vídeo curto favorecem. O rankter numera cada clipe e revela as legendas uma a uma na ordem que você escolher, e depois exporta um MP4 vertical para publicar em qualquer plataforma.`,
                body2: `Dez itens são o ponto ideal para uma contagem regressiva: suficientes para criar real expectativa e poucos o bastante para ficar abaixo de um minuto se você mantiver cada clipe enxuto. Arraste os cartões para definir a ordem, escreva uma legenda de uma linha para cada posição para o espectador saber por que ele está ali, e use a cor de destaque no título para o "Top 10" saltar aos olhos. A lista numerada se preenche sozinha enquanto o vídeo toca.`,
                faqs: [{
                    q: `Quantos clipes preciso para um Top 10?`,
                    a: `Quantos o seu Top 10 precisar. O rankter não limita o número de clipes, então dá para criar um Top 10 completo ou uma lista menor, e a numeração se ajusta sozinha.`
                }, {
                    q: `Os números de posição aparecem automaticamente?`,
                    a: `Sim. O rankter desenha a lista numerada na tela e revela cada item quando seu clipe toca; você não adiciona os números à mão.`
                }, {
                    q: `Onde posso postar um vídeo Top 10?`,
                    a: `Em qualquer lugar que aceite vídeo vertical: TikTok, Instagram Reels e YouTube Shorts. A exportação é um MP4 padrão de 1080×1920.`
                }, {
                    q: `Meus clipes são privados?`,
                    a: `Totalmente. Toda a renderização acontece no seu navegador com WebCodecs; nada é enviado a nenhum servidor.`
                }]
            },
            "reels-countdown-maker": {
                title: `Criador de contagem regressiva para Instagram Reels — rankter`,
                description: `Crie um vídeo de contagem regressiva para Instagram Reels. Envie clipes, ordene Top 5 ou Top 10, adicione legendas e exporte grátis um MP4 vertical 1080×1920.`,
                h1: `Criador de contagem regressiva para Instagram Reels`,
                lead: `Crie uma contagem regressiva com ranking no tamanho ideal para Reels: vertical 9:16, textos marcantes e exportação rápida no navegador.`,
                body: `O Reels é feito para o vídeo vertical 9:16, e contagens com ranking geram salvamentos e compartilhamentos. Ordene seus clipes e o rankter embute um título limpo e uma lista numerada que se preenche durante a reprodução, e exporta um MP4 pronto para o Reels.`,
                body2: `No Reels, salvamentos e compartilhamentos importam tanto quanto visualizações, e uma boa contagem regressiva conquista os dois: as pessoas salvam um Top 10 para rever e marcam amigos para discutir o #1. Mantenha o título curto para não esbarrar na interface do Instagram, deixe um respiro embaixo para a legenda e o crédito do áudio, e comece com seu melhor clipe para o Reel fisgar já no primeiro loop.`,
                faqs: [{
                    q: `Qual é o melhor tamanho para um Reel do Instagram?`,
                    a: `Vertical 1080×1920 (9:16). O rankter exporta exatamente isso, então seu vídeo de ranking preenche o player do Reels sem cortes.`
                }, {
                    q: `Como evito que o texto esbarre nos botões do Reels?`,
                    a: `O Instagram sobrepõe os botões à direita e a legenda embaixo. O título do rankter fica no topo e a lista fica centralizada, então ambos permanecem legíveis; deixe o título em uma linha por segurança.`
                }, {
                    q: `Posso postar a exportação direto no Reels?`,
                    a: `Sim. Salve o MP4 no seu celular ou galeria e suba no app do Instagram como Reel.`
                }, {
                    q: `Meu material fica privado?`,
                    a: `Sim. O rankter processa tudo localmente no seu navegador; seus clipes nunca são enviados.`
                }]
            },
            "how-to-make-a-top-5-video": {
                title: `Como fazer um vídeo de contagem regressiva Top 5 — rankter`,
                description: `Passo a passo: faça um vídeo de contagem regressiva Top 5 no navegador. Envie clipes, arraste para ordenar, adicione um título e exporte um MP4 vertical.`,
                h1: `Como fazer um vídeo de contagem regressiva Top 5`,
                lead: `Um guia rápido para criar um Top 5 com ranking — depois abra o estúdio gratuito e faça o seu.`,
                body: `Fazer um Top 5 costumava exigir um editor de desktop e horas de trabalho. Com o rankter você envia cinco clipes, ordena, adiciona um título e exporta: a lista numerada e a animação são feitas por você, e tudo roda localmente para que seu material nunca saia do dispositivo.`,
                body2: `Todo o processo leva alguns minutos e nenhuma experiência de edição. Comece reunindo cinco clipes curtos que claramente pertençam à mesma categoria e então decida a ordem: o mais fraco no #5, o melhor reservado para o #1. Escreva uma legenda para cada um para o espectador entender o ranking, escolha uma fonte de título marcante e exporte. Os passos abaixo explicam tudo, e o estúdio gratuito abre com um clique.`,
                faqs: [{
                    q: `Quanto tempo leva para fazer um vídeo Top 5?`,
                    a: `Alguns minutos. Com seus cinco clipes prontos, ordená-los, adicionar legendas e exportar é questão de arrastar, digitar e clicar.`
                }, {
                    q: `Preciso saber editar vídeo?`,
                    a: `Não. O rankter cuida da numeração, do layout e da animação de revelação; você só escolhe os clipes e a ordem.`
                }, {
                    q: `O que preciso para começar?`,
                    a: `Um navegador baseado em Chromium (Chrome ou Edge) com WebCodecs e cinco clipes curtos em MP4, MOV ou WebM.`
                }, {
                    q: `O que faz um bom Top 5?`,
                    a: `Um tema claro, uma ordem honesta e um #1 forte. Reserve seu melhor clipe para o fim para a contagem valer a pena.`
                }]
            }
        },
        de: {
            "ranking-video-maker": {
                title: `Ranking-Video-Maker — Top 5 & Top 10 | rankter`,
                description: `Kostenloser Ranking-Video-Maker im Browser. Ranke deine Clips in ein Top 5 oder Top 10, füge einen Titel hinzu und exportiere ein vertikales 1080×1920-MP4 für TikTok, Reels & Shorts.`,
                h1: `Ranking-Video-Maker`,
                lead: `Ranke deine Clips und mach daraus ein teilbares Top 5 oder Top 10 – vertikal, mit Texten und direkt im Browser exportiert.`,
                body: `Creator nennen es Ranking-Video: deine Clips vom besten zum schlechtesten (oder umgekehrt) mit einer nummerierten Liste im Bild. rankter lässt dich den Rang jedes Clips festlegen, die Reihenfolge für Spannung mischen und ein vertikales MP4 exportieren – ohne App, ohne Anmeldung, ohne Upload.`,
                body2: `Das Format funktioniert, weil es passives Zuschauen in eine Frage verwandelt –"Was ist die Nummer eins?"– die Zuschauer bis zur letzten Sekunde hält. Ein gutes Ranking-Video zählt rückwärts statt vorwärts, damit die Auflösung am Ende kommt, und versieht jeden Clip mit einem kurzen Text, der erklärt, warum er seinen Platz verdient. rankter übernimmt die Nummerierung und die Einblend-Animation, damit du dich auf die richtigen Clips und die richtige Reihenfolge konzentrieren kannst.`,
                faqs: [{
                    q: `Was ist ein Ranking-Video?`,
                    a: `Ein kurzes Video, das mehrere Clips in eine nummerierte Liste bringt –ein Top 5 oder Top 10– mit dem Rang im Bild. Die Spannung des Countdowns macht das Format so oft wieder anschaubar.`
                }, {
                    q: `Wie viele Clips sollte ein Ranking-Video haben?`,
                    a: `Top 5 und Top 10 sind die beliebtesten Formate, aber es gibt keine feste Grenze: Füge so viele Clips hinzu, wie deine Liste braucht – von einem schnellen Top 3 bis zu einem längeren Countdown –, und die Nummerierung passt sich automatisch an.`
                }, {
                    q: `Soll ich hoch- oder runterzählen?`,
                    a: `Rückwärts bis zur #1 zu zählen hebt sich den besten Clip fürs Ende auf und hält die Aufmerksamkeit länger. rankter lässt dich den Rang jedes Clips festlegen und sie in der Reihenfolge einblenden, die die meiste Spannung erzeugt.`
                }, {
                    q: `Werden meine Clips irgendwo hochgeladen?`,
                    a: `Nein. Alles wird lokal in deinem Browser mit WebCodecs verarbeitet; dein Material verlässt nie dein Gerät.`
                }]
            },
            "tiktok-countdown-video-maker": {
                title: `TikTok Ranking-Video-Maker — rankter`,
                description: `Erstelle kostenlos ein TikTok-Ranking-Video im Browser. Clips hochladen, Top 5 oder Top 10 sortieren, Titel hinzufügen und als vertikales 1080×1920-MP4 exportieren.`,
                h1: `TikTok Ranking-Video-Maker`,
                lead: `Erstelle in Minuten ein aufmerksamkeitsstarkes Ranking-Video für TikTok – ohne App, ohne Anmeldung, deine Clips werden nie hochgeladen.`,
                body: `Ranking-Videos gehören zu den am häufigsten erneut angeschauten TikTok-Formaten. rankter rendert deinen als scharfes 9:16-MP4 mit prägnantem Titel und einer nummerierten Liste, die beim Abspielen jedes Clips erscheint – damit alle bis zur #1 bleiben, ohne dass etwas auf einen Server hochgeladen wird.`,
                body2: `TikTok belohnt Wiedergabezeit, und ein Countdown ist darauf ausgelegt, sie zu gewinnen: die nummerierte Liste gibt Zuschauern einen Grund, bis zur Auflösung zu bleiben. Starte mit einer starken #5 oder #10, damit die erste Sekunde fesselt, halte jeden Clip kurz und knackig und lass den Text das Ranking erklären. rankter exportiert eine saubere 1080×1920-Datei ohne eingebranntes TikTok-Logo, sodass du Trending-Sounds und Text direkt in der App nach dem Posten hinzufügen kannst.`,
                faqs: [{
                    q: `Welche Größe sollte ein TikTok-Ranking-Video haben?`,
                    a: `Vertikal 1080×1920 (9:16) – genau das exportiert rankter, sodass es den Bildschirm ohne schwarze Balken oder Beschnitt füllt.`
                }, {
                    q: `Fügt rankter ein TikTok-Wasserzeichen hinzu?`,
                    a: `Nein. Der Export ist ein sauberes MP4 ohne TikTok-Branding und ohne erzwungenes rankter-Wasserzeichen. Du kannst optional deinen eigenen Wasserzeichen-Text hinzufügen.`
                }, {
                    q: `Wie lang sollte das Video sein?`,
                    a: `Unter 60 Sekunden. Ein Top 5 mit ein paar Sekunden pro Clip ist ideal: lang genug für den Countdown, kurz genug, um die Aufmerksamkeit zu halten.`
                }, {
                    q: `Kann ich Trending-Sounds hinzufügen?`,
                    a: `Exportiere aus rankter und füge dann beim Hochladen den Trending-Sound von TikTok in der App hinzu; so bleibt dein Clip für den Feed dieses Sounds sichtbar.`
                }]
            },
            "youtube-shorts-countdown-maker": {
                title: `YouTube Shorts Ranking-Video-Maker — rankter`,
                description: `Erstelle kostenlos ein YouTube-Shorts-Ranking-Video im Browser. Clips hochladen, Top 5 oder Top 10 ranken und ein vertikales 1080×1920-MP4 exportieren.`,
                h1: `YouTube Shorts Ranking-Video-Maker`,
                lead: `Erstelle in Minuten ein Top-5- oder Top-10-Ranking-Video als Short – vertikal 9:16, kräftige Texte und schneller Export im Browser, deine Clips verlassen nie dein Gerät.`,
                body: `YouTube Shorts erlaubt vertikale Videos bis zu drei Minuten, und Ranking-Videos gehören zu den fesselndsten. rankter macht aus deinen Clips einen Top-5- oder Top-10-Short in 1080×1920 mit Texten, die in deiner Reihenfolge erscheinen – bereit zum direkten Upload zu Shorts, kostenlos und privat.`,
                body2: `Shorts bevorzugt Videos, die Zuschauer bis zum Ende halten und sauber loopen, und ein Countdown macht beides: der "Was ist die #1?"-Haken trägt die Aufmerksamkeit bis zum letzten Clip. Setze deinen auffälligsten Moment nach vorn, damit der Feed ohne Thumbnail das Scrollen stoppt, halte das Tempo knapp (Shorts erlaubt bis zu drei Minuten, aber kürzere Countdowns halten die Aufmerksamkeit besser) und füge #Shorts zum Titel oder zur Beschreibung hinzu, damit YouTube ihn ins Shorts-Regal einordnet.`,
                faqs: [{
                    q: `Welche Anforderungen hat ein YouTube Short?`,
                    a: `Ein vertikales Video bis zu drei Minuten. rankter exportiert 1080×1920 mit 30 fps, was genau in den Shorts-Player passt. Jeder hochgeladene Ausgangsclip kann bis zu etwa 60 Sekunden lang sein; der fertige Short kann länger sein.`
                }, {
                    q: `Muss ich #Shorts hinzufügen?`,
                    a: `Es hilft YouTube, das Video als Short einzuordnen. Füge "#Shorts" beim Hochladen zum Titel oder zur Beschreibung hinzu.`
                }, {
                    q: `Kann ich meine eigene Musik verwenden?`,
                    a: `Ja: Der Ton deiner Clips bleibt im Export erhalten. Du kannst Clips in rankter auch stummschalten und nach dem Hochladen in YouTube Musik hinzufügen.`
                }, {
                    q: `Ist es kostenlos?`,
                    a: `Ja. rankter ist kostenlos und ohne erzwungenes Wasserzeichen – du kannst optional deinen eigenen Wasserzeichen-Text hinzufügen.`
                }]
            },
            "top-10-video-maker": {
                title: `Top-10-Video-Maker — Ranking | rankter`,
                description: `Erstelle online ein Top-10-Ranking-Video. Clips sortieren, Titel gestalten und ein vertikales MP4 für TikTok, Reels und Shorts exportieren – im Browser.`,
                h1: `Top-10-Video-Maker`,
                lead: `Mach aus zehn Clips ein sauberes Top-10-Ranking mit nummerierten Texten und einem prägnanten Titel – direkt im Browser gerendert.`,
                body: `Ein Top 10 hält Zuschauer bis zum Schluss – genau das, was Kurzvideo-Algorithmen bevorzugen. rankter nummeriert jeden Clip und blendet die Texte nacheinander in deiner Reihenfolge ein und exportiert dann ein vertikales MP4 für jede Plattform.`,
                body2: `Zehn Einträge sind der ideale Punkt für einen Countdown: genug, um echte Vorfreude aufzubauen, und wenige genug, um unter einer Minute zu bleiben, wenn du jeden Clip knapp hältst. Zieh die Karten, um die Reihenfolge festzulegen, schreib für jeden Rang einen einzeiligen Text, damit Zuschauer wissen, warum er dort steht, und nutze die Highlight-Farbe im Titel, damit das "Top 10" hervorsticht. Die nummerierte Liste füllt sich von selbst, während das Video läuft.`,
                faqs: [{
                    q: `Wie viele Clips brauche ich für ein Top 10?`,
                    a: `So viele, wie dein Top 10 braucht. rankter begrenzt die Clip-Anzahl nicht, du kannst also ein volles Top 10 oder eine kürzere Liste bauen, und die Nummerierung passt sich automatisch an.`
                }, {
                    q: `Erscheinen die Rangnummern automatisch?`,
                    a: `Ja. rankter zeichnet die nummerierte Liste ins Bild und blendet jeden Eintrag ein, wenn sein Clip läuft; du fügst die Nummern nicht von Hand hinzu.`
                }, {
                    q: `Wo kann ich ein Top-10-Video posten?`,
                    a: `Überall, wo vertikales Video läuft: TikTok, Instagram Reels und YouTube Shorts. Der Export ist ein Standard-MP4 mit 1080×1920.`
                }, {
                    q: `Sind meine Clips privat?`,
                    a: `Vollständig. Das gesamte Rendering passiert in deinem Browser mit WebCodecs; nichts wird auf einen Server hochgeladen.`
                }]
            },
            "reels-countdown-maker": {
                title: `Instagram Reels Ranking-Maker — rankter`,
                description: `Erstelle ein Ranking-Video für Instagram Reels. Clips hochladen, Top 5 oder Top 10 sortieren, Texte hinzufügen und kostenlos ein vertikales 1080×1920-MP4 exportieren.`,
                h1: `Instagram Reels Ranking-Maker`,
                lead: `Erstelle ein Ranking-Video perfekt im Reels-Format: vertikal 9:16, kräftige Overlays und schneller Export im Browser.`,
                body: `Reels ist für vertikales 9:16 gemacht, und Ranking-Videos bringen Speicherungen und Shares. Ranke deine Clips, und rankter brennt einen klaren Titel und eine nummerierte Liste ein, die sich beim Abspielen füllt, und exportiert ein MP4 für Reels.`,
                body2: `Bei Reels zählen Speicherungen und Shares genauso wie Aufrufe, und ein guter Countdown holt beides: Leute speichern ein Top 10, um es wiederzusehen, und markieren Freunde, um über die #1 zu streiten. Halte den Titel kurz, damit er die Instagram-Oberfläche nicht berührt, lass unten etwas Luft für Bildunterschrift und Audio-Credit, und starte mit deinem stärksten Clip, damit das Reel schon im ersten Loop fesselt.`,
                faqs: [{
                    q: `Welche Größe ist am besten für ein Instagram Reel?`,
                    a: `Vertikal 1080×1920 (9:16). rankter exportiert genau das, sodass dein Ranking-Video den Reels-Player ohne Beschnitt füllt.`
                }, {
                    q: `Wie halte ich Text von den Reels-Buttons frei?`,
                    a: `Instagram legt seine Buttons rechts und die Bildunterschrift unten über das Video. Der Titel von rankter sitzt oben und die Liste ist zentriert, sodass beide lesbar bleiben; halte den Titel sicherheitshalber einzeilig.`
                }, {
                    q: `Kann ich den Export direkt bei Reels posten?`,
                    a: `Ja. Speichere das MP4 auf deinem Handy oder in der Galerie und lade es in der Instagram-App als Reel hoch.`
                }, {
                    q: `Bleibt mein Material privat?`,
                    a: `Ja. rankter verarbeitet alles lokal in deinem Browser; deine Clips werden nie hochgeladen.`
                }]
            },
            "how-to-make-a-top-5-video": {
                title: `Top-5-Ranking-Video erstellen — Anleitung | rankter`,
                description: `Schritt für Schritt: Erstelle ein Top-5-Ranking-Video im Browser. Clips hochladen, per Drag & Drop sortieren, Titel hinzufügen und als vertikales MP4 exportieren.`,
                h1: `So erstellst du ein Top-5-Ranking-Video`,
                lead: `Eine kurze Anleitung für einen Ranking-Top-5 – und dann öffne das kostenlose Studio und leg selbst los.`,
                body: `Ein Top 5 zu erstellen bedeutete früher einen Desktop-Editor und stundenlange Arbeit. Mit rankter lädst du fünf Clips hoch, rankst sie, fügst einen Titel hinzu und exportierst – die nummerierte Liste und die Einblendung übernimmt rankter, und alles läuft lokal, sodass dein Material nie dein Gerät verlässt.`,
                body2: `Der ganze Vorgang dauert ein paar Minuten und braucht keine Schnitterfahrung. Sammle zuerst fünf kurze Clips, die klar zur selben Kategorie gehören, und entscheide dann die Reihenfolge: der schwächste auf #5, der beste für #1 aufgehoben. Schreib für jeden einen Text, damit Zuschauer das Ranking verstehen, wähle eine kräftige Titelschrift und exportiere. Die Schritte unten führen dich durch, und das kostenlose Studio öffnet sich mit einem Klick.`,
                faqs: [{
                    q: `Wie lange dauert es, ein Top-5-Video zu machen?`,
                    a: `Ein paar Minuten. Wenn deine fünf Clips bereit sind, sind Ranken, Texte hinzufügen und Exportieren eine Sache von Ziehen, Tippen und Klicken.`
                }, {
                    q: `Brauche ich Videoschnitt-Kenntnisse?`,
                    a: `Nein. rankter übernimmt Nummerierung, Layout und Einblend-Animation; du wählst nur die Clips und die Reihenfolge.`
                }, {
                    q: `Was brauche ich für den Start?`,
                    a: `Einen Chromium-basierten Browser (Chrome oder Edge) mit WebCodecs und fünf kurze Clips in MP4, MOV oder WebM.`
                }, {
                    q: `Was macht ein gutes Top 5 aus?`,
                    a: `Ein klares Thema, eine ehrliche Reihenfolge und eine starke #1. Heb deinen besten Clip fürs Ende auf, damit sich der Countdown lohnt.`
                }]
            }
        },
        fr: {
            "ranking-video-maker": {
                title: `Créateur de vidéo de classement (ranking) — Top 5 & Top 10 | rankter`,
                description: `Créateur de vidéo de classement gratuit dans ton navigateur. Classe tes clips en Top 5 ou Top 10, ajoute un titre et exporte un MP4 vertical 1080×1920 pour TikTok, Reels et Shorts.`,
                h1: `Créateur de vidéo de classement (ranking)`,
                lead: `Classe tes clips et transforme-les en Top 5 ou Top 10 partageable : vertical, légendé et exporté dans ton navigateur.`,
                body: `Les créateurs appellent ça une vidéo de classement (ranking) : tes clips ordonnés du meilleur au pire (ou l’inverse) avec une liste numérotée à l’écran. rankter te laisse définir le rang de chaque clip, mélanger l’ordre d’apparition pour le suspense et exporter un MP4 vertical — sans appli, sans inscription, sans envoi.`,
                body2: `Le format fonctionne parce qu’il transforme le visionnage passif en une question —"quel est le numéro un ?"— qui retient le spectateur jusqu’à la dernière seconde. Une bonne vidéo de classement compte à rebours plutôt qu’en avant, pour que le point culminant arrive à la fin, et associe à chaque clip une courte légende expliquant pourquoi il mérite sa place. rankter gère la numérotation et l’animation d’apparition, pour que tu te concentres sur le choix des bons clips et du bon ordre.`,
                faqs: [{
                    q: `Qu’est-ce qu’une vidéo de classement ?`,
                    a: `Une courte vidéo qui range plusieurs clips en une liste numérotée —un Top 5 ou Top 10— avec le rang à l’écran. Le suspense du compte à rebours rend le format très re-visionnable.`
                }, {
                    q: `Combien de clips une vidéo de classement doit-elle avoir ?`,
                    a: `Le Top 5 et le Top 10 sont les formats les plus courants, mais il n’y a pas de limite fixe : ajoute autant de clips que ta liste le demande, d’un Top 3 rapide à un compte à rebours plus long, et la numérotation s’ajuste automatiquement.`
                }, {
                    q: `Dois-je compter vers le haut ou vers le bas ?`,
                    a: `Compter à rebours jusqu’au #1 garde le meilleur clip pour la fin et retient l’attention plus longtemps. rankter te laisse définir le rang de chaque clip et les révéler dans l’ordre qui crée le plus de suspense.`
                }, {
                    q: `Mes clips sont-ils envoyés quelque part ?`,
                    a: `Non. Tout est traité localement dans ton navigateur avec WebCodecs ; tes rushes ne quittent jamais ton appareil.`
                }]
            },
            "tiktok-countdown-video-maker": {
                title: `Créateur de vidéo compte à rebours TikTok — rankter`,
                description: `Crée gratuitement une vidéo compte à rebours TikTok dans ton navigateur. Importe des clips, classe ton Top 5 ou Top 10 et exporte un MP4 vertical 1080×1920.`,
                h1: `Créateur de vidéo compte à rebours TikTok`,
                lead: `Crée en quelques minutes un compte à rebours classé qui capte l’attention sur TikTok : sans appli, sans inscription, et tes clips ne sont jamais envoyés.`,
                body: `Les comptes à rebours classés sont l’un des formats les plus re-visionnés sur TikTok. rankter génère le vôtre en MP4 9:16 net avec un titre percutant et une liste numérotée qui apparaît au fil des clips, pour garder les spectateurs jusqu’au #1, sans rien envoyer sur un serveur.`,
                body2: `TikTok récompense le temps de visionnage, et un compte à rebours est fait pour le gagner : la liste numérotée donne au spectateur une raison de rester jusqu’à la révélation. Commence par un #5 ou #10 fort pour accrocher dès la première seconde, garde chaque clip court et percutant, et laisse la légende expliquer le classement. rankter exporte un fichier 1080×1920 propre, sans logo TikTok incrusté, pour que tu ajoutes sons tendance et texte directement dans l’appli après publication.`,
                faqs: [{
                    q: `Quelle taille pour une vidéo de classement TikTok ?`,
                    a: `Vertical 1080×1920 (9:16) — exactement ce que rankter exporte, donc ça remplit l’écran sans bandes noires ni recadrage.`
                }, {
                    q: `rankter ajoute-t-il un filigrane TikTok ?`,
                    a: `Non. L’export est un MP4 propre, sans marque TikTok ni filigrane rankter imposé. Tu peux ajouter ton propre texte de filigrane si tu le souhaites.`
                }, {
                    q: `Quelle durée pour la vidéo ?`,
                    a: `Moins de 60 secondes. Un Top 5 avec quelques secondes par clip est idéal : assez long pour le compte à rebours, assez court pour tenir l’attention.`
                }, {
                    q: `Puis-je ajouter des sons tendance ?`,
                    a: `Exporte depuis rankter, puis ajoute l’audio tendance de TikTok dans l’appli au moment de publier ; ainsi ton clip reste éligible au fil de ce son.`
                }]
            },
            "youtube-shorts-countdown-maker": {
                title: `Créateur de vidéo compte à rebours pour YouTube Shorts — rankter`,
                description: `Crée gratuitement un compte à rebours YouTube Shorts dans ton navigateur. Importe des clips, classe ton Top 5 ou Top 10 et exporte un MP4 vertical 1080×1920.`,
                h1: `Créateur de vidéo compte à rebours pour YouTube Shorts`,
                lead: `Crée un Short compte à rebours Top 5 ou Top 10 en quelques minutes : vertical 9:16, légendes percutantes et un export rapide dans le navigateur, sans que tes clips quittent l’appareil.`,
                body: `YouTube Shorts accepte les vidéos verticales jusqu’à trois minutes, et les comptes à rebours classés sont parmi les plus addictifs. rankter transforme tes clips en un Short Top 5 ou Top 10 en 1080×1920 avec des légendes qui apparaissent dans ton ordre — prêt à publier sur Shorts, gratuit et privé.`,
                body2: `Shorts privilégie les vidéos qui retiennent jusqu’à la fin et bouclent proprement, et un compte à rebours fait les deux : l’accroche "quel est le #1 ?" porte l’attention jusqu’au dernier clip. Mets ton moment le plus frappant au début pour stopper le défilement dans un fil sans miniature, garde un rythme serré (Shorts accepte jusqu’à trois minutes, mais les comptes à rebours plus courts retiennent mieux l’attention) et ajoute #Shorts au titre ou à la description pour que YouTube le range dans l’étagère Shorts.`,
                faqs: [{
                    q: `Quelles sont les exigences d’un YouTube Short ?`,
                    a: `Une vidéo verticale jusqu’à trois minutes. rankter exporte du 1080×1920 à 30 ips, ce qui correspond exactement au lecteur Shorts. Chaque clip source que tu importes peut durer jusqu’à environ 60 secondes ; le Short final peut être plus long.`
                }, {
                    q: `Dois-je ajouter #Shorts ?`,
                    a: `Cela aide YouTube à classer la vidéo comme Short. Ajoute "#Shorts" au titre ou à la description au moment de la mise en ligne.`
                }, {
                    q: `Puis-je utiliser ma propre musique ?`,
                    a: `Oui : l’audio de tes clips est conservé dans l’export. Tu peux aussi couper le son des clips dans rankter et ajouter de la musique dans YouTube après la mise en ligne.`
                }, {
                    q: `Est-ce gratuit ?`,
                    a: `Oui. rankter est gratuit et sans filigrane imposé — tu peux ajouter ton propre texte de filigrane.`
                }]
            },
            "top-10-video-maker": {
                title: `Créateur de vidéo Top 10 — Compte à rebours | rankter`,
                description: `Crée une vidéo compte à rebours Top 10 en ligne. Classe des clips, stylise un titre et exporte un MP4 vertical pour TikTok, Reels et Shorts, dans le navigateur.`,
                h1: `Créateur de vidéo Top 10`,
                lead: `Transforme dix clips en un Top 10 soigné avec des légendes numérotées et un titre percutant, rendu dans ton navigateur.`,
                body: `Un Top 10 retient les spectateurs jusqu’au bout — exactement ce que privilégient les algorithmes de vidéo courte. rankter numérote chaque clip et révèle les légendes une à une dans ton ordre, puis exporte un MP4 vertical publiable partout.`,
                body2: `Dix éléments sont le point idéal pour un compte à rebours : assez pour créer une vraie attente, assez peu pour rester sous la minute si tu gardes chaque clip serré. Fais glisser les cartes pour définir l’ordre, écris une légende d’une ligne pour chaque rang afin que le spectateur sache pourquoi il est là, et utilise la couleur de surbrillance du titre pour faire ressortir le "Top 10". La liste numérotée se remplit toute seule pendant la lecture.`,
                faqs: [{
                    q: `Combien de clips pour un Top 10 ?`,
                    a: `Autant que ton Top 10 en a besoin. rankter ne limite pas le nombre de clips, tu peux donc faire un Top 10 complet ou une liste plus courte, et la numérotation s’ajuste seule.`
                }, {
                    q: `Les numéros de rang apparaissent-ils automatiquement ?`,
                    a: `Oui. rankter dessine la liste numérotée à l’écran et révèle chaque entrée quand son clip passe ; tu n’ajoutes pas les numéros à la main.`
                }, {
                    q: `Où puis-je publier une vidéo Top 10 ?`,
                    a: `Partout où la vidéo verticale passe : TikTok, Instagram Reels et YouTube Shorts. L’export est un MP4 standard en 1080×1920.`
                }, {
                    q: `Mes clips sont-ils privés ?`,
                    a: `Totalement. Tout le rendu se fait dans ton navigateur avec WebCodecs ; rien n’est envoyé à un serveur.`
                }]
            },
            "reels-countdown-maker": {
                title: `Créateur de compte à rebours pour Instagram Reels — rankter`,
                description: `Crée une vidéo compte à rebours pour Instagram Reels. Importe des clips, classe-les Top 5 ou Top 10, ajoute des légendes et exporte gratuitement un MP4 vertical 1080×1920.`,
                h1: `Créateur de compte à rebours pour Instagram Reels`,
                lead: `Crée un compte à rebours classé au format parfait pour Reels : vertical 9:16, textes percutants et un export rapide dans le navigateur.`,
                body: `Reels est conçu pour la vidéo verticale 9:16, et les comptes à rebours classés génèrent enregistrements et partages. Classe tes clips et rankter incruste un titre net et une liste numérotée qui se remplit à la lecture, puis exporte un MP4 prêt pour Reels.`,
                body2: `Sur Reels, les enregistrements et les partages comptent autant que les vues, et un bon compte à rebours obtient les deux : les gens enregistrent un Top 10 pour le revoir et identifient des amis pour débattre du #1. Garde le titre court pour qu’il ne heurte pas l’interface d’Instagram, laisse un peu d’air en bas pour la légende et le crédit audio, et commence par ton meilleur clip pour que le Reel accroche dès la première boucle.`,
                faqs: [{
                    q: `Quelle est la meilleure taille pour un Reel Instagram ?`,
                    a: `Vertical 1080×1920 (9:16). rankter exporte exactement cela, donc ta vidéo de classement remplit le lecteur Reels sans recadrage.`
                }, {
                    q: `Comment éviter que le texte touche les boutons de Reels ?`,
                    a: `Instagram superpose ses boutons à droite et la légende en bas. Le titre de rankter est en haut et la liste est centrée, donc les deux restent lisibles ; garde le titre sur une ligne par sécurité.`
                }, {
                    q: `Puis-je publier l’export directement sur Reels ?`,
                    a: `Oui. Enregistre le MP4 sur ton téléphone ou ta galerie et téléverse-le dans l’appli Instagram en tant que Reel.`
                }, {
                    q: `Mes rushes restent-ils privés ?`,
                    a: `Oui. rankter traite tout localement dans ton navigateur ; tes clips ne sont jamais envoyés.`
                }]
            },
            "how-to-make-a-top-5-video": {
                title: `Comment faire une vidéo compte à rebours Top 5 — rankter`,
                description: `Étape par étape : fais une vidéo compte à rebours Top 5 dans ton navigateur. Importe des clips, glisse pour classer, ajoute un titre et exporte un MP4 vertical.`,
                h1: `Comment faire une vidéo compte à rebours Top 5`,
                lead: `Un guide rapide pour créer un Top 5 classé — puis ouvre le studio gratuit et crée le tien.`,
                body: `Faire un Top 5 demandait autrefois un éditeur de bureau et des heures de travail. Avec rankter, tu importes cinq clips, tu les classes, tu ajoutes un titre et tu exportes : la liste numérotée et l’animation sont gérées pour toi, et tout tourne en local pour que tes rushes ne quittent jamais ton appareil.`,
                body2: `Tout le processus prend quelques minutes et aucune expérience de montage. Commence par rassembler cinq clips courts qui appartiennent clairement à la même catégorie, puis décide de l’ordre : le plus faible en #5, le meilleur gardé pour le #1. Écris une légende pour chacun afin que le spectateur comprenne le classement, choisis une police de titre percutante et exporte. Les étapes ci-dessous te guident, et le studio gratuit s’ouvre en un clic.`,
                faqs: [{
                    q: `Combien de temps pour faire une vidéo Top 5 ?`,
                    a: `Quelques minutes. Une fois tes cinq clips prêts, les classer, ajouter des légendes et exporter se résume à glisser, taper et cliquer.`
                }, {
                    q: `Faut-il des compétences en montage ?`,
                    a: `Non. rankter gère la numérotation, la mise en page et l’animation d’apparition ; tu choisis seulement les clips et l’ordre.`
                }, {
                    q: `De quoi ai-je besoin pour commencer ?`,
                    a: `Un navigateur basé sur Chromium (Chrome ou Edge) avec WebCodecs et cinq clips courts en MP4, MOV ou WebM.`
                }, {
                    q: `Qu’est-ce qui fait un bon Top 5 ?`,
                    a: `Un thème clair, un ordre honnête et un #1 fort. Garde ton meilleur clip pour la fin pour que le compte à rebours en vaille la peine.`
                }]
            }
        },
        it: {
            "ranking-video-maker": {
                title: `Creatore di video di classifica (ranking) — Top 5 e Top 10 | rankter`,
                description: `Creatore di video di classifica gratis nel browser. Ordina le tue clip in una Top 5 o Top 10, aggiungi un titolo ed esporta un MP4 verticale 1080×1920 per TikTok, Reels e Shorts.`,
                h1: `Creatore di video di classifica (ranking)`,
                lead: `Ordina le tue clip e trasformale in una Top 5 o Top 10 condivisibile: verticale, con didascalie ed esportata nel browser.`,
                body: `I creator lo chiamano video di classifica (ranking): le tue clip ordinate dalla migliore alla peggiore (o viceversa) con un elenco numerato a schermo. rankter ti fa impostare la posizione di ogni clip, mescolare l’ordine di comparsa per la suspense ed esportare un MP4 verticale — senza app, senza registrazione, senza caricare nulla.`,
                body2: `Il formato funziona perché trasforma la visione passiva in una domanda —"qual è il numero uno?"— che trattiene lo spettatore fino all’ultimo secondo. Un buon video di classifica conta alla rovescia anziché in avanti, così il momento clou arriva alla fine, e abbina a ogni clip una breve didascalia che spiega perché merita il suo posto. rankter gestisce la numerazione e l’animazione di comparsa, così ti concentri sulla scelta delle clip e dell’ordine giusti.`,
                faqs: [{
                    q: `Che cos’è un video di classifica?`,
                    a: `Un video breve che ordina più clip in un elenco numerato —una Top 5 o Top 10— con la posizione a schermo. La suspense del conto alla rovescia rende il formato molto riguardabile.`
                }, {
                    q: `Quante clip dovrebbe avere un video di classifica?`,
                    a: `Top 5 e Top 10 sono i formati più diffusi, ma non c’è un limite fisso: aggiungi tutte le clip che servono al tuo elenco, da una rapida Top 3 a un conto alla rovescia più lungo, e la numerazione si adatta da sola.`
                }, {
                    q: `Devo contare in su o in giù?`,
                    a: `Contare alla rovescia fino al #1 tiene la clip migliore per ultima e trattiene l’attenzione più a lungo. rankter ti fa impostare la posizione di ogni clip e rivelarle nell’ordine che crea più suspense.`
                }, {
                    q: `Le mie clip vengono caricate da qualche parte?`,
                    a: `No. Tutto viene elaborato localmente nel tuo browser con WebCodecs; il tuo materiale non lascia mai il dispositivo.`
                }]
            },
            "tiktok-countdown-video-maker": {
                title: `Creatore di video conto alla rovescia per TikTok — rankter`,
                description: `Crea gratis un video conto alla rovescia per TikTok nel browser. Carica clip, ordina la tua Top 5 o Top 10 ed esporta un MP4 verticale 1080×1920.`,
                h1: `Creatore di video conto alla rovescia per TikTok`,
                lead: `Crea in pochi minuti un conto alla rovescia con classifica che cattura l’attenzione su TikTok: senza app, senza registrazione e le clip non vengono mai caricate.`,
                body: `I conto alla rovescia con classifica sono tra i formati più riguardati su TikTok. rankter genera il tuo come MP4 9:16 nitido con un titolo d’impatto e un elenco numerato che compare mentre ogni clip scorre, per trattenere fino al #1, senza caricare nulla su un server.`,
                body2: `TikTok premia il tempo di visualizzazione, e un conto alla rovescia è fatto per guadagnarlo: l’elenco numerato dà allo spettatore un motivo per restare fino alla rivelazione. Parti con un #5 o #10 forte per agganciare nel primo secondo, mantieni ogni clip breve e incisiva e lascia che la didascalia spieghi la classifica. rankter esporta un file 1080×1920 pulito, senza logo TikTok impresso, così aggiungi suoni di tendenza e testo direttamente nell’app dopo la pubblicazione.`,
                faqs: [{
                    q: `Che dimensioni deve avere un video di classifica per TikTok?`,
                    a: `Verticale 1080×1920 (9:16) — esattamente ciò che esporta rankter, così riempie lo schermo senza bande nere o ritagli.`
                }, {
                    q: `rankter aggiunge una filigrana TikTok?`,
                    a: `No. L’esportazione è un MP4 pulito, senza branding TikTok né filigrana rankter obbligatoria. Puoi aggiungere il tuo testo di filigrana, se vuoi.`
                }, {
                    q: `Quanto deve durare il video?`,
                    a: `Meno di 60 secondi. Una Top 5 con pochi secondi per clip è ideale: abbastanza lunga per il conto alla rovescia, abbastanza breve da tenere l’attenzione.`
                }, {
                    q: `Posso aggiungere suoni di tendenza?`,
                    a: `Esporta da rankter, poi aggiungi l’audio di tendenza di TikTok nell’app al caricamento; così la tua clip resta idonea al feed di quel suono.`
                }]
            },
            "youtube-shorts-countdown-maker": {
                title: `Creatore di video conto alla rovescia per YouTube Shorts — rankter`,
                description: `Crea gratis un conto alla rovescia per YouTube Shorts nel browser. Carica clip, ordina la tua Top 5 o Top 10 ed esporta un MP4 verticale 1080×1920.`,
                h1: `Creatore di video conto alla rovescia per YouTube Shorts`,
                lead: `Crea uno Short conto alla rovescia Top 5 o Top 10 in pochi minuti: verticale 9:16, didascalie d’impatto ed esportazione veloce nel browser, senza che le clip lascino il dispositivo.`,
                body: `YouTube Shorts accetta video verticali fino a tre minuti, e i conto alla rovescia con classifica sono tra i più coinvolgenti. rankter trasforma le tue clip in uno Short Top 5 o Top 10 a 1080×1920 con didascalie che compaiono nell’ordine scelto — pronto da caricare su Shorts, gratis e privato.`,
                body2: `Shorts favorisce i video che trattengono fino alla fine e si ripetono in modo pulito, e un conto alla rovescia fa entrambe le cose: il gancio "qual è il #1?" porta l’attenzione fino all’ultima clip. Metti il momento più d’impatto all’inizio per fermare lo scorrimento in un feed senza miniatura, mantieni un ritmo serrato (gli Shorts accettano fino a tre minuti, ma i conto alla rovescia più brevi trattengono meglio l’attenzione) e aggiungi #Shorts al titolo o alla descrizione così YouTube lo colloca nello scaffale Shorts.`,
                faqs: [{
                    q: `Quali sono i requisiti di uno YouTube Short?`,
                    a: `Un video verticale fino a tre minuti. rankter esporta 1080×1920 a 30 fps, che si adatta esattamente al player Shorts. Ogni clip sorgente che carichi può durare fino a circa 60 secondi; lo Short finale può essere più lungo.`
                }, {
                    q: `Devo aggiungere #Shorts?`,
                    a: `Aiuta YouTube a classificare il video come Short. Aggiungi "#Shorts" nel titolo o nella descrizione al caricamento.`
                }, {
                    q: `Posso usare la mia musica?`,
                    a: `Sì: l’audio delle tue clip viene mantenuto nell’esportazione. Puoi anche silenziare le clip in rankter e aggiungere musica dentro YouTube dopo il caricamento.`
                }, {
                    q: `È gratis?`,
                    a: `Sì. rankter è gratis e senza filigrana obbligatoria: puoi aggiungere il tuo testo di filigrana.`
                }]
            },
            "top-10-video-maker": {
                title: `Creatore di video Top 10 — Conto alla rovescia | rankter`,
                description: `Crea online un video conto alla rovescia Top 10. Ordina le clip, personalizza un titolo ed esporta un MP4 verticale per TikTok, Reels e Shorts nel browser.`,
                h1: `Creatore di video Top 10`,
                lead: `Trasforma dieci clip in una Top 10 curata con didascalie numerate e un titolo d’impatto, renderizzata nel browser.`,
                body: `Una Top 10 tiene gli spettatori fino alla fine — proprio ciò che gli algoritmi dei video brevi premiano. rankter numera ogni clip e rivela le didascalie una a una nell’ordine scelto, poi esporta un MP4 verticale da pubblicare ovunque.`,
                body2: `Dieci elementi sono il punto ideale per un conto alla rovescia: abbastanza per creare vera attesa e abbastanza pochi per restare sotto il minuto se tieni ogni clip essenziale. Trascina le schede per impostare l’ordine, scrivi una didascalia di una riga per ogni posizione così lo spettatore sa perché è lì, e usa il colore di evidenziazione nel titolo per far risaltare la "Top 10". L’elenco numerato si riempie da solo mentre il video scorre.`,
                faqs: [{
                    q: `Quante clip servono per una Top 10?`,
                    a: `Quante ne serve alla tua Top 10. rankter non limita il numero di clip, così puoi creare una Top 10 completa o un elenco più corto, e la numerazione si adatta da sola.`
                }, {
                    q: `I numeri di posizione compaiono automaticamente?`,
                    a: `Sì. rankter disegna l’elenco numerato a schermo e rivela ogni voce quando scorre la sua clip; non aggiungi i numeri a mano.`
                }, {
                    q: `Dove posso pubblicare un video Top 10?`,
                    a: `Ovunque accetti video verticale: TikTok, Instagram Reels e YouTube Shorts. L’esportazione è un MP4 standard 1080×1920.`
                }, {
                    q: `Le mie clip sono private?`,
                    a: `Del tutto. Tutto il rendering avviene nel tuo browser con WebCodecs; nulla viene caricato su alcun server.`
                }]
            },
            "reels-countdown-maker": {
                title: `Creatore di conto alla rovescia per Instagram Reels — rankter`,
                description: `Crea un video conto alla rovescia per Instagram Reels. Carica clip, ordinale Top 5 o Top 10, aggiungi didascalie ed esporta gratis un MP4 verticale 1080×1920.`,
                h1: `Creatore di conto alla rovescia per Instagram Reels`,
                lead: `Crea un conto alla rovescia con classifica nel formato ideale per Reels: verticale 9:16, testi d’impatto ed esportazione veloce nel browser.`,
                body: `Reels è pensato per il video verticale 9:16, e i conto alla rovescia con classifica ottengono salvataggi e condivisioni. Ordina le clip e rankter incorpora un titolo pulito e un elenco numerato che si riempie durante la riproduzione, poi esporta un MP4 pronto per Reels.`,
                body2: `Su Reels, salvataggi e condivisioni contano quanto le visualizzazioni, e un buon conto alla rovescia ottiene entrambi: le persone salvano una Top 10 per rivederla e taggano gli amici per discutere del #1. Tieni il titolo corto così non tocca l’interfaccia di Instagram, lascia un po’ di spazio in basso per la didascalia e il credito audio, e parti dalla clip più forte così il Reel aggancia già al primo loop.`,
                faqs: [{
                    q: `Qual è la dimensione migliore per un Reel di Instagram?`,
                    a: `Verticale 1080×1920 (9:16). rankter esporta esattamente questo, così il tuo video di classifica riempie il player Reels senza ritagli.`
                }, {
                    q: `Come tengo il testo lontano dai pulsanti di Reels?`,
                    a: `Instagram sovrappone i pulsanti a destra e la didascalia in basso. Il titolo di rankter sta in alto e l’elenco è centrato, così restano leggibili; tieni il titolo su una riga per sicurezza.`
                }, {
                    q: `Posso pubblicare l’esportazione direttamente su Reels?`,
                    a: `Sì. Salva l’MP4 sul telefono o nella galleria e caricalo nell’app di Instagram come Reel.`
                }, {
                    q: `Il mio materiale resta privato?`,
                    a: `Sì. rankter elabora tutto localmente nel tuo browser; le tue clip non vengono mai caricate.`
                }]
            },
            "how-to-make-a-top-5-video": {
                title: `Come fare un video conto alla rovescia Top 5 — rankter`,
                description: `Passo dopo passo: crea un video conto alla rovescia Top 5 nel browser. Carica clip, trascina per ordinare, aggiungi un titolo ed esporta un MP4 verticale.`,
                h1: `Come fare un video conto alla rovescia Top 5`,
                lead: `Una guida rapida per creare una Top 5 con classifica, poi apri lo studio gratuito e creala tu.`,
                body: `Creare una Top 5 richiedeva un editor desktop e ore di lavoro. Con rankter carichi cinque clip, le ordini, aggiungi un titolo ed esporti: l’elenco numerato e l’animazione li fa rankter, e tutto gira in locale così il materiale non lascia mai il dispositivo.`,
                body2: `L’intero processo richiede pochi minuti e nessuna esperienza di montaggio. Inizia raccogliendo cinque clip brevi che appartengano chiaramente alla stessa categoria, poi decidi l’ordine: la più debole al #5, la migliore riservata al #1. Scrivi una didascalia per ognuna così lo spettatore capisce la classifica, scegli un font del titolo d’impatto ed esporta. I passaggi qui sotto ti guidano, e lo studio gratuito si apre con un clic.`,
                faqs: [{
                    q: `Quanto tempo serve per fare un video Top 5?`,
                    a: `Pochi minuti. Con le tue cinque clip pronte, ordinarle, aggiungere didascalie ed esportare è questione di trascinare, digitare e cliccare.`
                }, {
                    q: `Servono competenze di montaggio?`,
                    a: `No. rankter gestisce numerazione, layout e animazione di comparsa; tu scegli solo le clip e l’ordine.`
                }, {
                    q: `Cosa mi serve per iniziare?`,
                    a: `Un browser basato su Chromium (Chrome o Edge) con WebCodecs e cinque clip brevi in MP4, MOV o WebM.`
                }, {
                    q: `Cosa rende buona una Top 5?`,
                    a: `Un tema chiaro, un ordine onesto e un #1 forte. Riserva la clip migliore per la fine così il conto alla rovescia ripaga.`
                }]
            }
        },
        pl: {
            "ranking-video-maker": {
                title: `Kreator wideo z rankingiem — Top 5 i Top 10 | rankter`,
                description: `Darmowy kreator wideo z rankingiem w przeglądarce. Uszereguj klipy w Top 5 lub Top 10, dodaj tytuł i wyeksportuj pionowe MP4 1080×1920 na TikTok, Reels i Shorts.`,
                h1: `Kreator wideo z rankingiem`,
                lead: `Uszereguj klipy i zamień je w Top 5 lub Top 10 do udostępniania: pionowo, z napisami i eksportem w przeglądarce.`,
                body: `Twórcy nazywają to wideo z rankingiem: Twoje klipy ułożone od najlepszego do najgorszego (lub odwrotnie) z numerowaną listą na ekranie. rankter pozwala ustawić pozycję każdego klipu, przemieszać kolejność pojawiania się dla suspensu i wyeksportować pionowe MP4 — bez aplikacji, bez rejestracji, bez przesyłania.`
            },
            "tiktok-countdown-video-maker": {
                title: `Kreator wideo z odliczaniem na TikTok — rankter`,
                description: `Stwórz za darmo wideo z odliczaniem na TikTok w przeglądarce. Prześlij klipy, ułóż Top 5 lub Top 10 i wyeksportuj pionowe MP4 1080×1920.`,
                h1: `Kreator wideo z odliczaniem na TikTok`,
                lead: `Zbuduj przyciągające uwagę odliczanie z rankingiem na TikTok w kilka minut — bez aplikacji, bez rejestracji, a klipy nigdy nie są przesyłane.`,
                body: `Rankingowe odliczania to jeden z najczęściej oglądanych ponownie formatów na TikToku. rankter tworzy Twoje jako ostry MP4 9:16 z mocnym tytułem i numerowaną listą pojawiającą się w trakcie każdego klipu, by widzowie zostali do #1 — bez przesyłania czegokolwiek na serwer.`
            },
            "youtube-shorts-countdown-maker": {
                title: `Kreator wideo z odliczaniem na YouTube Shorts — rankter`,
                description: `Stwórz za darmo odliczanie na YouTube Shorts w przeglądarce. Prześlij klipy, uszereguj Top 5 lub Top 10 i wyeksportuj pionowe MP4 1080×1920.`,
                h1: `Kreator wideo z odliczaniem na YouTube Shorts`,
                lead: `Zbuduj Short z odliczaniem Top 5 lub Top 10 w kilka minut — pionowo 9:16, wyraziste napisy i szybki eksport w przeglądarce, a klipy nie opuszczają urządzenia.`,
                body: `YouTube Shorts obsługuje pionowe filmy do trzech minut, a rankingowe odliczania należą do najbardziej wciągających. rankter zamienia Twoje klipy w Short Top 5 lub Top 10 w 1080×1920 z napisami pojawiającymi się w wybranej kolejności — gotowy do wgrania na Shorts, za darmo i prywatnie.`
            },
            "top-10-video-maker": {
                title: `Kreator wideo Top 10 — Odliczanie | rankter`,
                description: `Stwórz wideo z odliczaniem Top 10 online. Uszereguj klipy, dopracuj tytuł i wyeksportuj pionowe MP4 na TikTok, Reels i Shorts w przeglądarce.`,
                h1: `Kreator wideo Top 10`,
                lead: `Zamień dziesięć klipów w dopracowane Top 10 z numerowanymi podpisami i mocnym tytułem, renderowane w przeglądarce.`,
                body: `Top 10 utrzymuje widzów do końca — dokładnie to, co promują algorytmy krótkich wideo. rankter numeruje każdy klip i odsłania podpisy jeden po drugim w wybranej kolejności, a następnie eksportuje pionowe MP4 na dowolną platformę.`
            },
            "reels-countdown-maker": {
                title: `Kreator odliczania na Instagram Reels — rankter`,
                description: `Stwórz wideo z odliczaniem na Instagram Reels. Prześlij klipy, ułóż Top 5 lub Top 10, dodaj podpisy i wyeksportuj za darmo pionowe MP4 1080×1920.`,
                h1: `Kreator odliczania na Instagram Reels`,
                lead: `Stwórz odliczanie z rankingiem w formacie idealnym dla Reels: pionowo 9:16, wyraziste napisy i szybki eksport w przeglądarce.`,
                body: `Reels jest stworzony do pionowego 9:16, a rankingowe odliczania zdobywają zapisy i udostępnienia. Uszereguj klipy, a rankter wtapia czysty tytuł i numerowaną listę, która wypełnia się podczas odtwarzania, i eksportuje MP4 gotowe na Reels.`
            },
            "how-to-make-a-top-5-video": {
                title: `Jak zrobić wideo z odliczaniem Top 5 — rankter`,
                description: `Krok po kroku: zrób wideo z odliczaniem Top 5 w przeglądarce. Prześlij klipy, przeciągnij, aby uszeregować, dodaj tytuł i wyeksportuj pionowe MP4.`,
                h1: `Jak zrobić wideo z odliczaniem Top 5`,
                lead: `Krótki przewodnik po tworzeniu Top 5 z rankingiem — a potem otwórz darmowe studio i zrób własne.`,
                body: `Zrobienie Top 5 oznaczało kiedyś edytor na komputer i godziny pracy. Z rankter przesyłasz pięć klipów, szeregujesz je, dodajesz tytuł i eksportujesz — numerowaną listą i animacją zajmuje się rankter, a wszystko działa lokalnie, więc materiał nigdy nie opuszcza urządzenia.`
            }
        },
        no: {
            "ranking-video-maker": {
                title: `Rangering-video-lager — Topp 5 & Topp 10 | rankter`,
                description: `Gratis rangering-video-lager i nettleseren. Ranger klippene dine til en Topp 5 eller Topp 10, legg til en tittel og eksporter en vertikal 1080×1920 MP4 for TikTok, Reels og Shorts.`,
                h1: `Rangering-video-lager`,
                lead: `Ranger klippene dine og gjør dem til en delbar Topp 5 eller Topp 10 – vertikal, med tekster og eksportert i nettleseren.`,
                body: `Skapere kaller det en rangeringsvideo: klippene dine sortert fra best til verst (eller omvendt) med en nummerert liste på skjermen. rankter lar deg sette rangeringen til hvert klipp, blande rekkefølgen for spenning og eksportere en vertikal MP4 – uten app, uten registrering, uten opplasting.`
            },
            "tiktok-countdown-video-maker": {
                title: `TikTok nedtellingsvideo-lager — rankter`,
                description: `Lag en gratis TikTok-nedtellingsvideo i nettleseren. Last opp klipp, ranger Topp 5 eller Topp 10 og eksporter en vertikal 1080×1920 MP4.`,
                h1: `TikTok nedtellingsvideo-lager`,
                lead: `Lag en oppmerksomhetsfangende rangert nedtelling for TikTok på minutter – uten app, uten registrering, og klippene lastes aldri opp.`,
                body: `Rangerte nedtellinger er blant de mest gjensette formatene på TikTok. rankter lager din som en skarp 9:16 MP4 med en tøff tittel og en nummerert liste som dukker opp mens hvert klipp spilles, så seerne blir til #1 – uten at noe lastes opp til en server.`
            },
            "youtube-shorts-countdown-maker": {
                title: `YouTube Shorts nedtellingsvideo-lager — rankter`,
                description: `Lag en gratis YouTube Shorts-nedtelling i nettleseren. Last opp klipp, ranger Topp 5 eller Topp 10 og eksporter en vertikal 1080×1920 MP4.`,
                h1: `YouTube Shorts nedtellingsvideo-lager`,
                lead: `Lag en Topp 5- eller Topp 10-nedtellings-Short på minutter – vertikal 9:16, tydelige tekster og rask eksport i nettleseren, uten at klippene forlater enheten.`,
                body: `YouTube Shorts støtter vertikale videoer på opptil tre minutter, og rangerte nedtellinger er blant de mest vanedannende. rankter gjør klippene dine til en Topp 5- eller Topp 10-Short i 1080×1920 med tekster som dukker opp i din rekkefølge – klar til å laste opp rett til Shorts, gratis og privat.`
            },
            "top-10-video-maker": {
                title: `Topp 10 video-lager — Nedtelling | rankter`,
                description: `Lag en Topp 10-nedtellingsvideo på nett. Ranger klipp, style en tittel og eksporter en vertikal MP4 for TikTok, Reels og Shorts i nettleseren.`,
                h1: `Topp 10 video-lager`,
                lead: `Gjør ti klipp om til en forseggjort Topp 10 med nummererte tekster og en tøff tittel, gjengitt i nettleseren.`,
                body: `En Topp 10 holder seerne til slutten – akkurat det kortvideo-algoritmene favoriserer. rankter nummererer hvert klipp og avslører tekstene én etter én i din rekkefølge, og eksporterer så en vertikal MP4 for enhver plattform.`
            },
            "reels-countdown-maker": {
                title: `Instagram Reels nedtellings-lager — rankter`,
                description: `Lag en nedtellingsvideo for Instagram Reels. Last opp klipp, ranger Topp 5 eller Topp 10, legg til tekster og eksporter gratis en vertikal 1080×1920 MP4.`,
                h1: `Instagram Reels nedtellings-lager`,
                lead: `Lag en rangert nedtelling i perfekt Reels-format: vertikal 9:16, tydelige tekster og rask eksport i nettleseren.`,
                body: `Reels er laget for vertikal 9:16, og rangerte nedtellinger gir lagringer og delinger. Ranger klippene, og rankter brenner inn en ren tittel og en nummerert liste som fylles ut under avspilling, og eksporterer en MP4 klar for Reels.`
            },
            "how-to-make-a-top-5-video": {
                title: `Slik lager du en Topp 5-nedtellingsvideo — rankter`,
                description: `Steg for steg: lag en Topp 5-nedtellingsvideo i nettleseren. Last opp klipp, dra for å rangere, legg til en tittel og eksporter en vertikal MP4.`,
                h1: `Slik lager du en Topp 5-nedtellingsvideo`,
                lead: `En rask guide til å lage en rangert Topp 5 – åpne deretter det gratis studioet og lag din egen.`,
                body: `Å lage en Topp 5 betydde før et skrivebordsprogram og timer med arbeid. Med rankter laster du opp fem klipp, rangerer dem, legger til en tittel og eksporterer – den nummererte listen og innblendingen ordner rankter, og alt kjører lokalt så opptakene aldri forlater enheten.`
            }
        },
        et: {
            "ranking-video-maker": {
                title: `Edetabeli video tegija (ranking) — Top 5 & Top 10 | rankter`,
                description: `Tasuta edetabeli video tegija brauseris. Järjesta klipid Top 5 või Top 10, lisa pealkiri ja ekspordi vertikaalne 1080×1920 MP4 TikToki, Reelsi ja Shortsi jaoks.`,
                h1: `Edetabeli video tegija (ranking)`,
                lead: `Järjesta klipid ja muuda need jagatavaks Top 5 või Top 10-ks – vertikaalne, tekstidega ja brauseris eksporditud.`,
                body: `Loojad nimetavad seda edetabeli videoks: su klipid järjestatud parimast halvimani (või vastupidi) nummerdatud loendiga ekraanil. rankter laseb määrata iga klipi koha, segada ilmumisjärjekorra põnevuse jaoks ja eksportida vertikaalse MP4 – ilma rakenduseta, ilma registreerimiseta, ilma üleslaadimiseta.`
            },
            "tiktok-countdown-video-maker": {
                title: `TikToki tagasiloenduse video tegija — rankter`,
                description: `Tee brauseris tasuta TikToki tagasiloenduse video. Laadi üles klipid, järjesta oma Top 5 või Top 10 ja ekspordi vertikaalne 1080×1920 MP4.`,
                h1: `TikToki tagasiloenduse video tegija`,
                lead: `Loo minutitega pilkupüüdev edetabeli tagasiloendus TikToki jaoks – ilma rakenduseta, ilma registreerimiseta ja klippe ei laadita kunagi üles.`,
                body: `Edetabeliga tagasiloendused on üks korduvvaadatavamaid TikToki formaate. rankter loob sinu oma terava 9:16 MP4-na löuva pealkirja ja nummerdatud loendiga, mis ilmub iga klipi mängides, et vaatajad jääksid kuni #1-ni – ilma et midagi serverisse laaditaks.`
            },
            "youtube-shorts-countdown-maker": {
                title: `YouTube Shortsi tagasiloenduse video tegija — rankter`,
                description: `Tee brauseris tasuta YouTube Shortsi tagasiloendus. Laadi üles klipid, järjesta oma Top 5 või Top 10 ja ekspordi vertikaalne 1080×1920 MP4.`,
                h1: `YouTube Shortsi tagasiloenduse video tegija`,
                lead: `Loo Top 5 või Top 10 tagasiloenduse Short minutitega – vertikaalne 9:16, selged tekstid ja kiire eksport brauseris, klipid ei lahku sinu seadmest.`,
                body: `YouTube Shorts toetab vertikaalseid kuni kolmeminutilisi videoid ja edetabeliga tagasiloendused on ühed kaasahaaravamad. rankter muudab su klipid Top 5 või Top 10 Shortsiks 1080×1920 tekstidega, mis ilmuvad sinu järjekorras – valmis otse Shortsi üles laadima, tasuta ja privaatselt.`
            },
            "top-10-video-maker": {
                title: `Top 10 video tegija — Tagasiloendus | rankter`,
                description: `Tee veebis Top 10 tagasiloenduse video. Järjesta klipid, kujunda pealkiri ja ekspordi vertikaalne MP4 TikToki, Reelsi ja Shortsi jaoks brauseris.`,
                h1: `Top 10 video tegija`,
                lead: `Muuda kümme klippi lihvitud Top 10-ks nummerdatud pealdiste ja löuva pealkirjaga, renderdatud brauseris.`,
                body: `Top 10 hoiab vaatajaid lõpuni – just seda lühivideote algoritmid eelistavad. rankter nummerdab iga klipi ja paljastab tekstid ükshaaval sinu järjekorras ning ekspordib seejärel vertikaalse MP4 igale platvormile.`
            },
            "reels-countdown-maker": {
                title: `Instagram Reelsi tagasiloenduse tegija — rankter`,
                description: `Tee tagasiloenduse video Instagram Reelsi jaoks. Laadi üles klipid, järjesta Top 5 või Top 10, lisa pealdised ja ekspordi tasuta vertikaalne 1080×1920 MP4.`,
                h1: `Instagram Reelsi tagasiloenduse tegija`,
                lead: `Loo edetabeli tagasiloendus Reelsi jaoks ideaalses formaadis: vertikaalne 9:16, selged pealdised ja kiire eksport brauseris.`,
                body: `Reels on loodud vertikaalse 9:16 jaoks ja edetabeliga tagasiloendused toovad salvestusi ja jagamisi. Järjesta klipid ja rankter põletab sisse puhta pealkirja ja nummerdatud loendi, mis täitub mängides, ning ekspordib Reelsiks valmis MP4.`
            },
            "how-to-make-a-top-5-video": {
                title: `Kuidas teha Top 5 tagasiloenduse video — rankter`,
                description: `Samm-sammult: tee brauseris Top 5 tagasiloenduse video. Laadi üles klipid, lohista järjestamiseks, lisa pealkiri ja ekspordi vertikaalne MP4.`,
                h1: `Kuidas teha Top 5 tagasiloenduse video`,
                lead: `Kiire juhend edetabeli Top 5 loomiseks – seejärel ava tasuta stuudio ja tee oma.`,
                body: `Top 5 tegemine tähendas varem töölauaredaktorit ja tunde tööd. rankteriga laadid üles viis klippi, järjestad need, lisad pealkirja ja ekspordid – nummerdatud loendi ja animatsiooni teeb rankter ning kõik töötab lokaalselt, nii et su materjal ei lahku kunagi seadmest.`
            }
        },
        lv: {
            "ranking-video-maker": {
                title: `Ranžēšanas video veidotājs — Top 5 un Top 10 | rankter`,
                description: `Bezmaksas ranžēšanas video veidotājs pārlūkā. Sakārto klipus Top 5 vai Top 10, pievieno virsrakstu un eksportē vertikālu 1080×1920 MP4 TikTok, Reels un Shorts.`,
                h1: `Ranžēšanas video veidotājs`,
                lead: `Sakārto klipus un pārvērt tos kopīgojamā Top 5 vai Top 10 – vertikāli, ar tekstiem un eksportēts pārlūkā.`,
                body: `Veidotāji to sauc par ranžēšanas video: tavi klipi sakārtoti no labākā līdz sliktākajam (vai otrādi) ar numurētu sarakstu ekrānā. rankter ļauj iestatīt katra klipa vietu, sajaukt parādīšanās secību intrigai un eksportēt vertikālu MP4 – bez lietotnes, bez reģistrācijas, bez augšupielādes.`
            },
            "tiktok-countdown-video-maker": {
                title: `TikTok atpakaļskaitīšanas video veidotājs — rankter`,
                description: `Izveido bez maksas TikTok atpakaļskaitīšanas video pārlūkā. Augšupielādē klipus, sakārto savu Top 5 vai Top 10 un eksportē vertikālu 1080×1920 MP4.`,
                h1: `TikTok atpakaļskaitīšanas video veidotājs`,
                lead: `Dažās minūtēs izveido uzmanību piesaistošu atpakaļskaitīšanu ar rangu TikTok: bez lietotnes, bez reģistrācijas, un klipi nekad netiek augšupielādēti.`,
                body: `Ranžēti atpakaļskaitījumi ir viens no visvairāk pārskatītajiem TikTok formātiem. rankter izveido tavu kā asu 9:16 MP4 ar spēcīgu virsrakstu un numurētu sarakstu, kas parādās katram klipam atskaņojoties, lai skatītāji paliktu līdz #1 — neko neaugšupielādējot serverī.`
            },
            "youtube-shorts-countdown-maker": {
                title: `YouTube Shorts atpakaļskaitīšanas video veidotājs — rankter`,
                description: `Izveido bez maksas YouTube Shorts atpakaļskaitīšanu pārlūkā. Augšupielādē klipus, sakārto Top 5 vai Top 10 un eksportē vertikālu 1080×1920 MP4.`,
                h1: `YouTube Shorts atpakaļskaitīšanas video veidotājs`,
                lead: `Izveido Top 5 vai Top 10 atpakaļskaitīšanas Short dažās minūtēs – vertikāli 9:16, skaidri teksti un ātrs eksports pārlūkā, klipi nepamet tavu ierīci.`,
                body: `YouTube Shorts atbalsta vertikālus video līdz trīs minūtēm, un ranžēti atpakaļskaitījumi ir vieni no aizraujošākajiem. rankter pārvērš tavus klipus Top 5 vai Top 10 Short formātā 1080×1920 ar tekstiem, kas parādās tavā secībā — gatavs augšupielādei Shorts, bez maksas un privāti.`
            },
            "top-10-video-maker": {
                title: `Top 10 video veidotājs — Atpakaļskaitīšana | rankter`,
                description: `Izveido tiešsaistē Top 10 atpakaļskaitīšanas video. Sakārto klipus, noformē virsrakstu un eksportē vertikālu MP4 TikTok, Reels un Shorts pārlūkā.`,
                h1: `Top 10 video veidotājs`,
                lead: `Pārvērt desmit klipus izsmalcinātā Top 10 ar numurētiem parakstiem un spēcīgu virsrakstu, atveidots pārlūkā.`,
                body: `Top 10 notur skatītājus līdz galam — tieši to īso video algoritmi atbalsta. rankter numurē katru klipu un atklāj tekstus pa vienam tavā secībā, pēc tam eksportē vertikālu MP4 jebkurai platformai.`
            },
            "reels-countdown-maker": {
                title: `Instagram Reels atpakaļskaitīšanas veidotājs — rankter`,
                description: `Izveido atpakaļskaitīšanas video Instagram Reels. Augšupielādē klipus, sakārto Top 5 vai Top 10, pievieno parakstus un eksportē bez maksas vertikālu 1080×1920 MP4.`,
                h1: `Instagram Reels atpakaļskaitīšanas veidotājs`,
                lead: `Izveido atpakaļskaitīšanu ar rangu ideālā Reels formātā: vertikāli 9:16, skaidri paraksti un ātrs eksports pārlūkā.`,
                body: `Reels ir veidots vertikālajam 9:16, un ranžēti atpakaļskaitījumi gūst saglabājumus un kopīgojumus. Sakārto klipus, un rankter iegulst tīru virsrakstu un numurētu sarakstu, kas aizpildās atskaņošanas laikā, un eksportē Reels gatavu MP4.`
            },
            "how-to-make-a-top-5-video": {
                title: `Kā izveidot Top 5 atpakaļskaitīšanas video — rankter`,
                description: `Soli pa solim: izveido Top 5 atpakaļskaitīšanas video pārlūkā. Augšupielādē klipus, velc, lai sakārtotu, pievieno virsrakstu un eksportē vertikālu MP4.`,
                h1: `Kā izveidot Top 5 atpakaļskaitīšanas video`,
                lead: `Ātrs ceļvedis Top 5 ar rangu izveidei — pēc tam atver bezmaksas studiju un izveido savu.`,
                body: `Top 5 izveide agrāk nozīmēja darbvirsmas redaktoru un stundām ilgu darbu. Ar rankter augšupielādē piecus klipus, sakārto tos, pievieno virsrakstu un eksportē — numurēto sarakstu un animāciju paveic rankter, un viss darbojas lokāli, tāpēc materiāls nekad nepamet tavu ierīci.`
            }
        },
        lt: {
            "ranking-video-maker": {
                title: `Reitingo vaizdo kūrėjas — Top 5 ir Top 10 | rankter`,
                description: `Nemokamas reitingo vaizdo kūrėjas naršyklėje. Surikiuok klipus į Top 5 arba Top 10, pridėk pavadinimą ir eksportuok vertikalų 1080×1920 MP4 TikTok, Reels ir Shorts.`,
                h1: `Reitingo vaizdo kūrėjas`,
                lead: `Surikiuok klipus ir paversk juos dalytinu Top 5 arba Top 10 – vertikaliai, su antraštėmis ir eksportuota naršyklėje.`,
                body: `Kūrėjai tai vadina reitingo vaizdo įrašu: tavo klipai surikiuoti nuo geriausio iki blogiausio (ar atvirkščiai) su numeruotu sąrašu ekrane. rankter leidžia nustatyti kiekvieno klipo vietą, sumaišyti pasirodymo tvarką intrigai ir eksportuoti vertikalų MP4 – be programėlės, be registracijos, be įkėlimo.`
            },
            "tiktok-countdown-video-maker": {
                title: `TikTok atgalinės atskaitos vaizdo kūrėjas — rankter`,
                description: `Sukurk nemokamai TikTok atgalinės atskaitos vaizdo įrašą naršyklėje. Įkelk klipus, surikiuok savo Top 5 arba Top 10 ir eksportuok vertikalų 1080×1920 MP4.`,
                h1: `TikTok atgalinės atskaitos vaizdo kūrėjas`,
                lead: `Per kelias minutes sukurk dėmesį patraukiančią atgalinę atskaitą su reitingu TikTok: be programėlės, be registracijos, o klipai niekada neįkeliami.`,
                body: `Reitinguoti atgaliniai skaičiavimai yra vienas dažniausiai peržiūrimų TikTok formatų. rankter sukuria tavąjį kaip aiškų 9:16 MP4 su įtaigiu pavadinimu ir sunumeruotu sąrašu, pasirodančiu grojant kiekvienam klipui, kad žiūrovai liktų iki #1 — nieko neįkeliant į serverį.`
            },
            "youtube-shorts-countdown-maker": {
                title: `YouTube Shorts atgalinės atskaitos vaizdo kūrėjas — rankter`,
                description: `Sukurk nemokamai YouTube Shorts atgalinę atskaitą naršyklėje. Įkelk klipus, surikiuok Top 5 arba Top 10 ir eksportuok vertikalų 1080×1920 MP4.`,
                h1: `YouTube Shorts atgalinės atskaitos vaizdo kūrėjas`,
                lead: `Sukurk Top 5 arba Top 10 atgalinės atskaitos Short per kelias minutes – vertikaliai 9:16, ryškūs tekstai ir greitas eksportas naršyklėje, klipai nepalieka tavo įrenginio.`,
                body: `YouTube Shorts palaiko vertikalius vaizdo įrašus iki trijų minučių, o reitinguoti atgaliniai skaičiavimai yra vieni įtraukiančiausių. rankter paverčia tavo klipus Top 5 arba Top 10 Short formatu 1080×1920 su antraštėmis, pasirodančiomis tavo tvarka — paruošta įkelti tiesiai į Shorts, nemokamai ir privačiai.`
            },
            "top-10-video-maker": {
                title: `Top 10 vaizdo kūrėjas — Atgalinė atskaita | rankter`,
                description: `Sukurk internete Top 10 atgalinės atskaitos vaizdo įrašą. Surikiuok klipus, apipavidalink pavadinimą ir eksportuok vertikalų MP4 TikTok, Reels ir Shorts naršyklėje.`,
                h1: `Top 10 vaizdo kūrėjas`,
                lead: `Paversk dešimt klipų nušlifuotu Top 10 su numeruotomis antraštėmis ir įtaigiu pavadinimu, atvaizduota naršyklėje.`,
                body: `Top 10 išlaiko žiūrovus iki galo — būtent tai, ką skatina trumpų vaizdo įrašų algoritmai. rankter sunumeruoja kiekvieną klipą ir atskleidžia antraštes po vieną tavo tvarka, tada eksportuoja vertikalų MP4 bet kuriai platformai.`
            },
            "reels-countdown-maker": {
                title: `Instagram Reels atgalinės atskaitos kūrėjas — rankter`,
                description: `Sukurk atgalinės atskaitos vaizdo įrašą Instagram Reels. Įkelk klipus, surikiuok Top 5 arba Top 10, pridėk antraštes ir eksportuok nemokamai vertikalų 1080×1920 MP4.`,
                h1: `Instagram Reels atgalinės atskaitos kūrėjas`,
                lead: `Sukurk atgalinę atskaitą su reitingu tobulu Reels formatu: vertikaliai 9:16, ryškios antraštės ir greitas eksportas naršyklėje.`,
                body: `Reels sukurtas vertikaliam 9:16, o reitinguoti atgaliniai skaičiavimai pelno išsaugojimus ir dalijimusis. Surikiuok klipus, ir rankter įterpia švarią antraštę ir sunumeruotą sąrašą, kuris pildosi grojant, bei eksportuoja Reels paruoštą MP4.`
            },
            "how-to-make-a-top-5-video": {
                title: `Kaip sukurti Top 5 atgalinės atskaitos vaizdo įrašą — rankter`,
                description: `Žingsnis po žingsnio: sukurk Top 5 atgalinės atskaitos vaizdo įrašą naršyklėje. Įkelk klipus, vilk, kad surikiuotum, pridėk pavadinimą ir eksportuok vertikalų MP4.`,
                h1: `Kaip sukurti Top 5 atgalinės atskaitos vaizdo įrašą`,
                lead: `Greitas vadovas, kaip sukurti Top 5 su reitingu — tada atverk nemokamą studiją ir sukurk savo.`,
                body: `Anksčiau Top 5 kūrimas reiškė darbalaukio redaktorių ir valandas darbo. Su rankter įkeli penkis klipus, juos surikiuoji, pridedi pavadinimą ir eksportuoji — sunumeruotą sąrašą ir animaciją atlieka rankter, o viskas veikia vietoje, todėl medžiaga niekada nepalieka tavo įrenginio.`
            }
        }
    };

function Wi(e, t) {
    return Ui[e][t]
}
var Gi = (e, t, n, r, i) => ({
        src: `/guides/img/${e}.webp`,
        alt: t,
        width: n,
        height: r,
        caption: i
    }),
    Ki = {
        title: `How to Use the rankter Studio: Every Control Explained | rankter`,
        description: `A complete walkthrough of the rankter studio: adding clips, rank vs play order, the revealing caption list, title styling, layout, cover image and export, with screenshots.`,
        h1: `How to use the rankter studio: every control, explained`,
        lead: `This walkthrough covers every panel in the studio in the order you’ll use them. The screenshots come from the studio itself, and the example frames were rendered by the same code that draws your export.`,
        blocks: [{
            kind: `image`,
            ...Gi(`studio-overview`, `The rankter studio with five clips loaded: a clip list on the left, the video preview in the middle, and export and title panels on the right.`, 1200, 750, `The studio: your clips on the left, a live preview in the middle, export and styling panels on the right. The footage is abstract placeholder video generated for this guide.`)
        }, {
            kind: `prose`,
            heading: `How the studio is laid out`,
            paragraphs: [`The studio has three columns. On the left you add clips and set their order. In the middle is the preview. On the right are the export button and the styling panels: Title, Caption list, Layout and Cover / thumbnail.`, `The preview draws every frame at the full export size of 1080×1920 and scales it down to fit your screen, so what you see is what you get: the exporter calls the same drawing code. Everything runs in your browser. Your clips are never uploaded, and the project is saved in this browser on this device as you work, so a reload brings it back.`]
        }, {
            kind: `prose`,
            heading: `1. Add your clips`,
            paragraphs: [`Drop video files onto the upload box or click Browse files. The studio accepts MP4, MOV, M4V and WebM files of up to 500 MB and about 60 seconds each. There’s no limit on how many clips you add. A Top 3, Top 5, Top 10 or longer list all work, and the numbering follows the number of clips.`, `Each clip plays in full in the finished video; there is no trim control in the studio. Cut each clip down to its best few seconds before importing it. The guide to preparing clips shows quick ways to do that on a phone or computer. If a file is rejected, a notice explains why: wrong type, over 500 MB, over 60 seconds, or a video the browser can’t decode.`]
        }, {
            kind: `prose`,
            heading: `2. Rank and play order: the key idea`,
            paragraphs: [`Every clip card shows two numbers, and they mean different things. The small number on the left (01, 02, 03…) is the play position: the order the clips appear in the video. The yellow badge (#1, #2…) is the rank: the clip’s place in the list on screen.`, `Change the play order by dragging a card by its handle (⠿). The handle also works from the keyboard: focus it, press Space, move with the arrow keys and press Space again to drop. Change a rank by picking a number from the badge. The clip that held that rank swaps with it, so every rank is always used exactly once.`, `New clips get the next free rank in the order you add them. Shuffle randomizes the play order only, and each clip keeps its rank. That lets you reveal a ranking out of order for suspense. For a classic countdown, give your best clip #1 and drag it to the bottom so it plays last.`]
        }, {
            kind: `image`,
            ...Gi(`ui-clip-list`, `The clip list with five cards. Play position 01 has rank #5, 02 has #4, 03 has #3 and 04 has #2. Each card has a caption field.`, 360, 687, `Five clips set up as a countdown. Play position 01 holds rank #5, and #1 plays last.`)
        }, {
            kind: `prose`,
            heading: `3. Label each rank`,
            paragraphs: [`The caption field on each card is the label shown next to that clip’s number in the on-screen list. Keep labels to a few words. They’re drawn on one line and don’t wrap, so a long label runs off the right edge of the frame.`, `The list always shows every rank from #1 down, sorted by rank and not by play order. Ranks that haven’t played yet show only a dimmed number. When a clip starts, its label appears in the Active color. After it finishes, the label stays on screen in the normal text color, so the full ranking builds up as the video plays.`]
        }, {
            kind: `gallery`,
            heading: `What viewers see as the countdown plays`,
            items: [Gi(`reveal-step-1`, `Frame from the first clip: only the #5 label is visible.`, 540, 960, `Clip 1 of 5: #5 plays and its label appears.`), Gi(`reveal-step-3`, `Frame from the third clip: labels for #5, #4 and #3 are visible, #3 highlighted.`, 540, 960, `Clip 3 of 5: #3 is active; #4 and #5 stay revealed.`), Gi(`reveal-step-5`, `Frame from the last clip: all five labels are visible and #1 is highlighted.`, 540, 960, `Clip 5 of 5: #1 plays last and the whole list is showing.`), Gi(`reveal-shuffled`, `Frame after shuffling: #1, #3 and #5 are revealed while #2 and #4 are still dim.`, 540, 960, `After Shuffle: same ranks, new play order. #3, #5 and #1 have played; #2 and #4 are still hidden.`)]
        }, {
            kind: `prose`,
            heading: `4. Style the title`,
            paragraphs: [`Type your title (up to 80 characters) in the Title panel. It’s centered at the top of the frame and wraps automatically to stay inside the side margins. Press Enter to choose where a line breaks yourself. Blank lines are kept as space, so starting the title with a blank line moves it one line lower, which helps on apps that draw tabs across the top of the video.`, `Below the text box, every word appears as a chip. Tap a chip to switch that word to the Highlight color, and tap again to switch it back. You can also pick the Font (nine display fonts), the Title size (40–200 px on the 1080-wide frame), the Stroke width (0–30 px) and Stroke color, and the main Text color. The small preview inside the panel caps its size so it always fits; the video preview shows the real size.`]
        }, {
            kind: `image`,
            ...Gi(`ui-title-panel`, `The Title panel: title text box, word chips with SCREENSAVER highlighted, highlight color swatches, font menu, a styled title preview, and size and stroke sliders.`, 400, 827, `The Title panel. The word SCREENSAVER is toggled to the highlight color.`)
        }, {
            kind: `prose`,
            heading: `5. Style the caption list`,
            paragraphs: [`The Caption list panel controls the numbered list. It has its own Font, plus List size (20–90 px), List position (where the top of the list sits, from 2% to 80% of the frame height) and Item spacing (0–60 px of extra space between rows). Text color is for revealed labels, and Active color is for the clip that’s playing right now.`, `Rainbow rank numbers gives each number its own color, and the studio skips colors too close to your text and active colors so the numbers stay distinct. Turn it off to use one Number color for every rank.`]
        }, {
            kind: `prose`,
            heading: `6. Adjust the layout`,
            paragraphs: [`Video height sets how much of the frame the footage fills (20–100%), and Video position moves that band up or down: 0% is the top, 50% the middle and 100% the bottom. The footage is scaled to fill the band completely and cropped from the center, so a landscape clip in a tall band loses its sides. To show a 16:9 clip uncropped, set Video height to about 32%. The rest of the frame is filled with the Background color.`, `Watermark text is optional, and it’s empty unless you type something. Whatever you enter (up to 40 characters, such as your @handle) is drawn along the bottom edge of every frame, including the cover. It has its own font and left, center or right alignment. Nothing else is ever added to your video.`]
        }, {
            kind: `image`,
            ...Gi(`ui-layout-panel`, `The Layout panel with Video height, Video position, Background color and Watermark text controls.`, 400, 327, `The Layout panel.`)
        }, {
            kind: `prose`,
            heading: `7. Add a cover (optional)`,
            paragraphs: [`A cover is an image shown full-screen as the first or last frames of the video. Use it as a title card, or as a clean frame to pick as the thumbnail when you post. Choose First frame or Last frame and a Duration from 0.1 to 3 seconds (0.5 seconds by default). The image is scaled and cropped to fill the frame, and no clip audio plays while it’s on screen.`]
        }, {
            kind: `prose`,
            heading: `8. Preview`,
            paragraphs: [`Press play to watch the whole video with every overlay. The buttons skip to the previous or next clip, and the segmented bar under the preview has one segment per clip, so clicking a segment jumps to that clip. The mute button only silences the preview. To make the exported file silent, use Remove audio in the Export panel. The header shows the clip count and the total running time.`]
        }, {
            kind: `prose`,
            heading: `9. Export`,
            paragraphs: [`Click Export MP4 in the Export panel (or Export video in the header). The studio mixes the audio from all your clips, then plays through the video, drawing each frame with your overlays and encoding it with your browser’s built-in video encoder. The result is a vertical 1080×1920 MP4 at 30 fps with H.264 video. Audio is AAC, or Opus on the few Chromium builds that can’t encode AAC.`, `Export runs at about the speed of playback, so a 30-second video takes roughly 30 seconds plus a few seconds to finish. Keep the tab visible while it runs. When it’s done, the file downloads as rankter-<number>.mp4. Exporting needs Chrome or Edge on a desktop or laptop. If something goes wrong, the export troubleshooting guide covers every error message.`]
        }, {
            kind: `image`,
            ...Gi(`ui-export-panel`, `The Export panel: resolution 1080 × 1920 (HD), a Remove audio switch, and the Export MP4 button.`, 400, 205, `The Export panel.`)
        }, {
            kind: `callout`,
            tone: `tip`,
            text: `Your project is saved in this browser as you work: clips, order, ranks, labels and styling. Reloading restores it. A different browser or device starts empty, and Clear all removes everything after asking you to confirm.`
        }],
        faqs: [{
            q: `Can I trim clips inside rankter?`,
            a: `No. Each clip plays in full, so trim it to the length you want before importing. Any phone’s photo app can do it in a few taps, and the guide to preparing clips covers iPhone, Android, Windows, Mac and ffmpeg.`
        }, {
            q: `What’s the difference between rank and play position?`,
            a: `Rank is the clip’s place in the on-screen list (#1 is the winner). Play position is when the clip appears in the video. You set them separately, which is how a countdown plays #5 first and #1 last.`
        }, {
            q: `Does the preview look exactly like the export?`,
            a: `Yes. The preview and the exporter use the same drawing code at the same 1080×1920 size. The preview is only scaled down to fit your screen.`
        }, {
            q: `Can I make a Top 3 or a Top 20?`,
            a: `Yes. There’s no clip limit, and the list grows with the number of clips. Longer lists need a smaller list size or a shorter video band to fit; the Top 10 page shows settings that work.`
        }],
        related: [{
            label: `Preparing clips: trim, convert, organise`,
            to: `guides/prepare-clips-for-a-ranking-video`
        }, {
            label: `Fonts and title styles`,
            to: `guides/ranking-video-fonts-and-titles`
        }, {
            label: `Text placement and safe zones`,
            to: `guides/text-placement-safe-zones`
        }, {
            label: `Export troubleshooting`,
            to: `guides/video-export-troubleshooting`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    qi = (e, t, n) => Gi(`font-${e}`, `The title and ranked list of a sample video rendered in ${t}.`, 480, 444, n),
    Ji = {
        title: `Best Fonts for Ranking Video Titles, With Examples | rankter`,
        description: `See all nine rankter title fonts rendered on the same ranking video frame, plus practical rules for title length, highlight color, stroke width and size so text stays readable on a phone.`,
        h1: `Fonts and title styles for ranking videos`,
        lead: `The title is the first thing viewers read, and it has to work at phone size in under a second. Here are all nine studio fonts rendered on the same frame, followed by the settings that keep titles readable over real footage.`,
        blocks: [{
            kind: `prose`,
            paragraphs: [`A ranking video title has one job: tell viewers what’s being ranked before they scroll away. That favors heavy display fonts, which stay legible small, and condensed ones, which fit more words per line at a large size. Each sample below is a real frame from the studio’s compositor. The same title and list are drawn in each font at the default sizes (title 96 px, list 40 px), so the only difference is the typeface.`]
        }, {
            kind: `gallery`,
            heading: `All nine fonts, side by side`,
            items: [qi(`anton`, `Anton`, `Anton: tall, heavy and condensed. The default title font, and it fits long titles at big sizes.`), qi(`archivo-black`, `Archivo Black`, `Archivo Black: wide and very heavy. Hits hard but fits fewer words per line.`), qi(`bebas-neue`, `Bebas Neue`, `Bebas Neue: clean condensed capitals. It has no lowercase, so labels render in caps too.`), qi(`rubik`, `Rubik`, `Rubik: softly rounded and very legible. The default list font.`), qi(`oswald`, `Oswald`, `Oswald: a condensed poster sans, lighter and more editorial than Anton.`), qi(`montserrat`, `Montserrat`, `Montserrat: a wide geometric sans. Modern, but long titles wrap sooner.`), qi(`poppins`, `Poppins`, `Poppins: geometric and round; clean and contemporary.`), qi(`teko`, `Teko`, `Teko: squared-off and very condensed. Sporty, a natural fit for gaming lists.`), qi(`bangers`, `Bangers`, `Bangers: slanted comic-book capitals. Playful, best for funny or chaotic lists.`)]
        }, {
            kind: `table`,
            heading: `Which font for which kind of video`,
            columns: [`Kind of video`, `Title font`, `List font`, `Why`],
            rows: [
                [`Gaming highlights, sports`, `Teko or Anton`, `Rubik`, `Condensed, energetic capitals; Rubik keeps labels readable`],
                [`Food and taste tests`, `Archivo Black`, `Poppins`, `Bold and friendly without looking like a meme`],
                [`Funny fails, pets`, `Bangers`, `Rubik`, `Comic energy in the title, calm labels underneath`],
                [`Travel, lifestyle`, `Montserrat`, `Poppins`, `Clean geometric shapes suit scenic footage`],
                [`Products, tech, apps`, `Oswald`, `Rubik`, `Neutral and editorial; reads as a review, not a joke`],
                [`Long titles of any kind`, `Anton or Bebas Neue`, `Rubik`, `The most words per line at large sizes`]
            ],
            note: `These are starting points, not rules. Choose by what your footage feels like, then check that the title still reads at phone size in the preview.`
        }, {
            kind: `prose`,
            heading: `Keep the title short`,
            paragraphs: [`The title box takes up to 80 characters, but the best ranking titles are three to six words: what’s ranked, and how many. The studio wraps the title automatically to stay inside the side margins, and each extra line pushes everything lower (one line is 1.08 times the title size, about 104 px at the default 96 px). At default settings, a four-word title in Anton fits on one line.`, `To control where a two-line title breaks, press Enter at the break point. Each part is centered on its own line, and a deliberate break usually reads better than an automatic one.`]
        }, {
            kind: `prose`,
            heading: `Highlight one or two words`,
            paragraphs: [`Tap a word chip in the Title panel to switch that word to the Highlight color. Highlight the subject (“SNACKS”, “SAVES”) or the hook (“#1”, “WORST”). One or two highlighted words pull the eye; highlight everything and nothing stands out.`, `Pick a highlight color that contrasts with both your text color and your footage. The default yellow (#ffd400) on white text with a black stroke works over almost anything. The list’s Active color is the same yellow by default, which visually ties the title to the clip that’s playing. If you change one, consider changing the other to match.`]
        }, {
            kind: `prose`,
            heading: `Stroke: the outline that keeps text readable`,
            paragraphs: [`Stroke draws an outline behind every letter. On the plain background above the video band you can turn it off, but as soon as text sits over footage, bright or busy frames can swallow letters with no outline. The default 8 px stroke handles most footage. Go up to 15–20 px for very bright or detailed clips. Heavy strokes thicken letters, so on very condensed fonts like Teko, check that the gaps inside the letters don’t fill in.`]
        }, {
            kind: `gallery`,
            heading: `Stroke width over bright footage`,
            items: [Gi(`stroke-0`, `Title with no stroke over a bright gradient: the white letters blend into the background.`, 540, 260, `Stroke 0 px: white letters fade into bright footage.`), Gi(`stroke-8`, `Title with an 8 pixel black stroke over a bright gradient: clearly readable.`, 540, 260, `Stroke 8 px (default): readable over most footage.`), Gi(`stroke-20`, `Title with a 20 pixel black stroke: very bold outline.`, 540, 260, `Stroke 20 px: maximum punch for very busy clips.`)]
        }, {
            kind: `prose`,
            heading: `Size`,
            paragraphs: [`Title size is measured on the 1080-pixel-wide frame, so it looks the same however big the preview is. As a rule of thumb, 84–110 px suits a one- or two-line title, and 120 px or more works for a short, punchy title of two or three words. For the list, 34–44 px keeps a Top 5 or Top 10 readable without crowding the frame.`]
        }, {
            kind: `callout`,
            tone: `note`,
            text: `All nine fonts are open-source (SIL Open Font License) and ship with rankter, so they load without contacting a font service and look identical in the preview and the export. Custom font uploads aren’t supported.`
        }],
        faqs: [{
            q: `Can I use my own font?`,
            a: `Not at the moment. The studio offers nine bundled display fonts, chosen to cover condensed, wide, rounded and playful styles.`
        }, {
            q: `Why does the title look smaller in the Title panel than in the video?`,
            a: `The styled preview inside the Title panel caps its size and stroke so it always fits the panel. The video preview in the middle shows the true size.`
        }, {
            q: `Can the title and list use different fonts?`,
            a: `Yes. The Title and Caption list panels each have their own font menu. A heavy condensed title over a softer list font (for example Anton with Rubik) is a reliable pairing.`
        }, {
            q: `Why are my lowercase labels showing in capitals?`,
            a: `You’re probably using Bebas Neue, which only has capital letterforms. Switch the list font to Rubik or Poppins for mixed case.`
        }],
        related: [{
            label: `How to use the studio`,
            to: `guides/how-to-use-the-studio`
        }, {
            label: `Text placement and safe zones`,
            to: `guides/text-placement-safe-zones`
        }, {
            label: `Ranking video script template`,
            to: `guides/ranking-video-script-template`
        }, {
            label: `Try the fonts in the studio`,
            to: ``
        }]
    },
    V = {
        title: `How to Trim and Prepare Clips for a Ranking Video | rankter`,
        description: `Trim, convert and organise clips before you build a ranking video: free ways to cut clips on iPhone, Android, Windows and Mac, ffmpeg commands, and the formats rankter accepts.`,
        h1: `Preparing clips for a ranking video: trim, convert, organise`,
        lead: `rankter plays every clip in full, so the editing that matters happens before you import. That means cutting each clip to its best few seconds, saving it in a format the browser can read, and naming files so the ranking is obvious.`,
        blocks: [{
            kind: `prose`,
            paragraphs: [`A ranking video is only as tight as its clips. The studio has no trim control: whatever is in the file plays, start to finish. Ten minutes spent cutting clips beforehand matters more than any style setting. Decide how long each clip should be (the timing planner does the math for a target length), then cut each source clip to that length using one of the methods below.`]
        }, {
            kind: `table`,
            heading: `What rankter accepts`,
            columns: [``, `Limit or behavior`, `Notes`],
            rows: [
                [`File types`, `MP4, MOV, M4V, WebM`, `Convert AVI, MKV, WMV or GIF files to MP4 first`],
                [`Length`, `About 60 seconds per clip`, `The finished video can be longer; the limit is per source clip`],
                [`File size`, `500 MB per clip`, `Trimming usually brings a clip far below this`],
                [`Video codec`, `Anything your browser can decode`, `H.264 is the safest. HEVC/H.265 depends on your computer, and ProRes usually fails`],
                [`Number of clips`, `No fixed limit`, `Top 5 and Top 10 are formats, not caps`],
                [`Orientation`, `Any`, `Footage is scaled to fill the video band and cropped from the center`]
            ]
        }, {
            kind: `prose`,
            heading: `Find the moment first`,
            paragraphs: [`Before cutting anything, watch each source clip and note where the best few seconds start and end. Start just before the action, so viewers see the setup, and end right on the payoff. A 3–8 second window is typical for a fast countdown, and #1 often earns a second or two more. Write the timestamps next to each rank in your script worksheet and you can trim everything in one pass.`]
        }, {
            kind: `steps`,
            heading: `Trim on iPhone or iPad`,
            ordered: !0,
            items: [`Open the video in the Photos app and tap Edit.`, `Drag the yellow handles at either end of the timeline to the start and end you want. Play it back to check.`, `Tap Done, then choose Save Video as New Clip. That keeps the original untouched.`, `If the studio can’t read iPhone clips on your computer, they may be HEVC. Setting Camera → Formats → Most Compatible in Settings records H.264 from then on.`]
        }, {
            kind: `steps`,
            heading: `Trim on Android`,
            ordered: !0,
            items: [`Open the video in Google Photos and tap Edit.`, `Drag the handles on the timeline to the section you want.`, `Tap Save copy so the original stays intact.`, `Many phones’ own gallery apps (Samsung Gallery, for example) have a similar trim tool under Edit.`]
        }, {
            kind: `steps`,
            heading: `Trim on Windows`,
            ordered: !0,
            items: [`Open the video in the Photos app and choose the trim option in the toolbar.`, `Drag the start and end handles, preview, and save a copy.`, `For several clips at once, Clipchamp (included with Windows 11) can split one long recording into many short exports.`]
        }, {
            kind: `steps`,
            heading: `Trim on a Mac`,
            ordered: !0,
            items: [`Open the video in QuickTime Player and choose Edit → Trim (⌘T).`, `Drag the yellow handles, then click Trim.`, `Choose File → Export As → 1080p. If you’re offered a format, pick Greater Compatibility (H.264).`]
        }, {
            kind: `code`,
            heading: `Trim and convert with ffmpeg (any computer)`,
            code: [`# Fast cut, no re-encoding: 6 seconds starting at 0:12`, `ffmpeg -ss 00:00:12 -i input.mp4 -t 6 -c copy clip-1.mp4`, ``, `# Frame-accurate cut, saved as a widely compatible H.264/AAC MP4`, `ffmpeg -ss 00:00:12 -i input.mov -t 6 -c:v libx264 -crf 18 -preset medium \\`, `  -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart clip-1.mp4`, ``, `# Convert an MKV, AVI or HEVC file to H.264 MP4 without cutting`, `ffmpeg -i input.mkv -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k clip.mp4`].join(`
`),
            caption: `ffmpeg is a free command-line tool for Windows, macOS and Linux. The fast cut (-c copy) can only start on a keyframe, so the start may shift by a fraction of a second; re-encode when the exact frame matters. CRF 18 is visually close to the original.`
        }, {
            kind: `prose`,
            heading: `Landscape clips in a vertical video`,
            paragraphs: [`The studio scales each clip to fill the video band completely and crops whatever doesn’t fit, centered. In the default band (62% of the frame height, 1080×1190 px), a 16:9 landscape clip shows only about the middle half of its width. That’s fine when the action is centered. When it isn’t, you have two options.`, `Option one is to show the whole frame: in the Layout panel, set Video height to about 32%. The band is then the same shape as a 16:9 clip and nothing is cropped, leaving plenty of room above for the title and list. Option two is to crop the clip yourself before importing, so the subject is where you want it. The ffmpeg command below cuts a vertical 9:16 slice from a landscape clip; change X (pixels from the left edge) to move the slice toward the action.`]
        }, {
            kind: `code`,
            code: [`# Vertical 9:16 slice from a landscape clip, starting X pixels from the left`, `ffmpeg -i input.mp4 -vf "crop=ih*9/16:ih:X:0" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy vertical.mp4`].join(`
`)
        }, {
            kind: `prose`,
            heading: `Name files by rank`,
            paragraphs: [`The studio gives clips ranks in the order you add them. Name your trimmed files by rank (01-fractal-zoom.mp4, 02-neon-glow.mp4 and so on) and add them together: they usually arrive in name order, so each clip lands on the right rank. Then drag the cards into the play order you want, for example #5 at the top for a countdown. Dragging changes only the play order; ranks stay where you set them.`]
        }, {
            kind: `prose`,
            heading: `Check the audio`,
            paragraphs: [`Each clip brings its own audio, and the studio places it on one timeline. If one clip is much louder than the rest, viewers will notice the jump. Level it before importing: most phone editors have a volume control, and ffmpeg can normalize loudness in one step (below). If you plan to add music or a trending sound in the TikTok, Instagram or YouTube editor, you can turn on Remove audio in the Export panel instead and export a silent video.`]
        }, {
            kind: `code`,
            code: `# Normalize loudness (video stream copied untouched)
ffmpeg -i input.mp4 -af loudnorm -c:v copy -c:a aac -b:a 192k leveled.mp4`
        }, {
            kind: `callout`,
            tone: `tip`,
            text: `Keep a folder per video with the trimmed copies and leave your originals alone. If a rank changes later, you only re-trim one clip.`
        }],
        faqs: [{
            q: `Why isn’t there a trim tool in the studio?`,
            a: `The studio doesn’t have one today, so each clip plays in full. Phone photo apps trim in seconds without re-encoding much, and trimmed files are smaller, which makes importing and exporting faster.`
        }, {
            q: `Does trimming lower the quality?`,
            a: `A stream-copy cut (ffmpeg -c copy, or a phone’s basic trim) doesn’t re-encode, so quality is unchanged. Re-encoding at CRF 18 looks visually the same as the original for social video.`
        }, {
            q: `My clip is longer than 60 seconds. What do I do?`,
            a: `Cut the part you need. The 60-second limit applies to each source clip, not to the finished video. A ranking clip rarely needs more than 10 seconds anyway.`
        }, {
            q: `Should I film vertically?`,
            a: `If you can, yes. Vertical clips fill the frame with no cropping at any video height. Landscape clips work too; use a Video height of about 32% to show them uncropped, or crop them yourself.`
        }],
        related: [{
            label: `Ranking video timing planner`,
            to: `tools/ranking-video-timing-planner`
        }, {
            label: `How to use the studio`,
            to: `guides/how-to-use-the-studio`
        }, {
            label: `Export troubleshooting`,
            to: `guides/video-export-troubleshooting`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    Yi = {
        title: `Safe Zones for Ranking Videos: Text Placement on TikTok, Reels & Shorts | rankter`,
        description: `Keep your title and ranked list clear of the buttons and captions TikTok, Instagram Reels and YouTube Shorts draw over your video, with example frames and the exact rankter settings to use.`,
        h1: `Text placement and safe zones for vertical ranking videos`,
        lead: `TikTok, Reels and Shorts all draw their own interface on top of your video. Here’s roughly where it lands, how rankter’s layout sits against it, and the settings that keep your title and list readable.`,
        blocks: [{
            kind: `prose`,
            paragraphs: [`Every short-video app overlays the same three things. Tabs or a search bar run along the top, a column of buttons (like, comment, share, profile) runs down the right side, and the caption, account name and sound sit across the bottom. Exact positions differ by app, device, screen shape and app version, and they change often, so there’s no pixel-perfect template that stays right. The zones below are the conservative margins we design rankter examples around. Treat them as a starting point, then check your video in each app before posting.`]
        }, {
            kind: `gallery`,
            heading: `Before and after`,
            items: [Gi(`layout-zones`, `A full-height ranking video frame with pink zones marked at the top, right and bottom. The title sits inside the top zone.`, 540, 960, `Full-height video with the title at its default position: the title sits under the top strip. Pink areas: approximate overlay zones on a 1080×1920 frame. A top strip of about 150 px, a right-hand column about 180 px wide, and a bottom band of about 400 px. Illustrative only; not measured from any one app.`), Gi(`layout-zones-adjusted`, `The same video adjusted so the title, list and footage avoid the marked zones.`, 540, 960, `Adjusted: a blank first title line, title size 84, Video height 52% at position 62%, list at 24%. The text clears all three zones.`)]
        }, {
            kind: `table`,
            heading: `The zones we design around`,
            columns: [`Zone`, `Approx. area on 1080×1920`, `What’s usually there`, `Keep out of it`],
            rows: [
                [`Top strip`, `Top ~150 px`, `Feed tabs, search, live and status icons`, `The first line of your title`],
                [`Right column`, `Right ~180 px, from ~40% to ~85% down`, `Like, comment, share, profile, sound buttons`, `The ends of long list labels`],
                [`Bottom band`, `Bottom ~400 px`, `Account name, caption text, sound name, progress bar`, `List rows, your watermark if it matters, key action`],
                [`Everything else`, `The center-left of the frame`, `Nothing`, `Your title, list and the key action`]
            ],
            note: `Footage can run under the zones without problems; viewers expect that. It’s text and the key moment of each clip that need to stay clear.`
        }, {
            kind: `prose`,
            heading: `How rankter’s default layout sits`,
            paragraphs: [`By default the title starts 70 px from the top. That’s comfortable on a plain background, but on apps that draw feed tabs across the top, the first line of the title can sit underneath them. The list starts at 24% of the height (about 460 px down), left-aligned with a 60 px margin, so it stays clear of the right-hand buttons as long as labels are short.`, `The video band fills the bottom 62% of the frame, so the footage extends under the bottom band. That’s usually fine, but the bottom of each clip will be partly covered in the feed. The optional watermark is drawn along the very bottom edge, inside the bottom band, so expect it to be hidden in most feeds. It’s still in the file if someone downloads or re-uploads your video.`]
        }, {
            kind: `steps`,
            heading: `Settings that keep text clear`,
            ordered: !0,
            items: [`Push the title down. In the Title panel, press Enter before your title text to add a blank first line. Blank lines are kept, so the title starts one line lower (one line is 1.08 times the title size, about 104 px at 96 px). Lowering the size to around 84 px keeps it compact.`, `Keep labels short. List labels are drawn on one line and don’t wrap. If a label reaches the right third of the frame, shorten it or reduce the List size.`, `End the list above the bottom band. The list takes List position + number of rows × (List size × 1.25 + Item spacing). A default Top 5 ends at about 40% of the height, well clear. A Top 10 needs a smaller size or a higher position (see the Top 10 page).`, `Lift the footage if the bottom matters. Set Video position below 100% so the band no longer touches the bottom edge. For example, Video height 52% at position 62% leaves the bottom band mostly over plain background.`, `Check in the app. Upload as a draft or private video and look at it on a phone before publishing. That’s the only reliable test for the current version of each app.`]
        }, {
            kind: `gallery`,
            heading: `Three layouts that work`,
            items: [Gi(`layout-default`, `Default layout: title on plain background at top, list below it, footage filling the bottom 62%.`, 540, 960, `Default: footage in the bottom 62%, title and list on the plain background above it.`), Gi(`layout-centered`, `Centered layout: footage band in the middle of the frame, with the title and list above it.`, 540, 960, `Centered band: Video height 50%, position 50%. The list sits at 11% with size 34 so it fits above the footage.`), Gi(`layout-full-bleed`, `Full-bleed layout: footage fills the frame, title and list drawn over it with strokes.`, 540, 960, `Full-bleed: Video height 100%, list at 30%. The strokes on the title and list keep them readable over the footage.`)]
        }, {
            kind: `prose`,
            heading: `Platform notes`,
            paragraphs: [`TikTok: the For You and Following tabs sit across the top of the feed, the buttons stack down the right, and the caption and sound sit at the bottom. A long caption expands upward over your video when a viewer taps it, which is another reason to keep text out of the lower part of the frame.`, `Instagram Reels: the button column and the caption with account name follow the same pattern. Your profile grid shows a cropped version of the Reel’s cover, so if you want the title visible there, use a cover frame with the title near the middle.`, `YouTube Shorts: the channel name, video title and subscribe button sit across the bottom, with the buttons on the right. Vertical or square videos up to three minutes long are treated as Shorts.`]
        }, {
            kind: `callout`,
            tone: `note`,
            text: `rankter’s preview shows your video without any platform interface on top. The zone frames on this page were drawn specially for this guide, and the studio doesn’t overlay them.`
        }],
        faqs: [{
            q: `Why doesn’t this page give exact pixel safe zones for each app?`,
            a: `The overlays move with app updates and differ between phones, so exact numbers go out of date quickly. The margins here are deliberately conservative. Check your own video in each app before publishing.`
        }, {
            q: `Is it a problem if footage goes under the buttons?`,
            a: `Not really. Viewers are used to it. Keep the title, the list labels and the key moment of each clip clear; background footage can run under the interface.`
        }, {
            q: `Can I move the title lower without a blank line?`,
            a: `The title is always anchored near the top. A blank first line is how to move it down; each blank line moves it one line height lower.`
        }, {
            q: `Where should my @handle go?`,
            a: `The watermark field puts it on the bottom edge, where feeds usually cover it. If you want it visible while the video plays in the feed, put it in the title or in the label of your final clip.`
        }],
        related: [{
            label: `Fonts and title styles`,
            to: `guides/ranking-video-fonts-and-titles`
        }, {
            label: `How to use the studio`,
            to: `guides/how-to-use-the-studio`
        }, {
            label: `Top 10 video maker`,
            to: `top-10-video-maker`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    Xi = {
        title: `What’s New in rankter | Changelog`,
        description: `Dated notes on what changed in rankter: new guides and tools, studio fixes and export changes.`,
        h1: `What’s new in rankter`,
        lead: `A dated log of changes to the studio and the site, newest first.`,
        blocks: [{
            kind: `steps`,
            heading: `13 November 2026`,
            ordered: !1,
            items: [`New guides: a complete studio walkthrough, fonts and title styles (all nine fonts rendered on a real frame), preparing and trimming clips, and text placement and safe zones for TikTok, Reels and Shorts.`, `Guides can now include screenshots and frames rendered by the studio’s own compositor.`, `The ranking video maker, Top 5, Top 10, TikTok, Reels and Shorts pages now carry format-specific advice, including list settings that fit ten items above the video.`, `A Guides link now appears in the header of every page.`]
        }, {
            kind: `steps`,
            heading: `18 October 2026`,
            ordered: !1,
            items: [`Every feature is free for everyone. Export is a single vertical full-HD option (1080×1920, 30 fps); the locked 4K option was removed.`, `Fixed the clip-size error message, which said 100 MB in English, German, Spanish, French and Portuguese. The real limit is 500 MB per clip.`, `New guide: export troubleshooting, with fixes for stuck, failed or silent exports and for clips that won’t import.`, `Added About, Contact and Privacy pages, and a contact address: ${xi}.`]
        }, {
            kind: `steps`,
            heading: `28 September 2026`,
            ordered: !1,
            items: [`Launched the guides section with a ranking video script template and 30 ranking video ideas across five niches.`, `New tool: the ranking video timing planner, which works out how long each clip should be for a target video length.`, `Corrected copy on every page and language: exports never carry a forced watermark, and YouTube Shorts can be up to three minutes long.`]
        }, {
            kind: `prose`,
            paragraphs: [`Changes before September 2026 aren’t listed here. Spotted a bug or want a feature? Email ${xi}.`]
        }],
        related: [{
            label: `Ranking video guides`,
            to: `guides`
        }, {
            label: `About rankter`,
            to: `about`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    Zi = [`guides`, `guides/how-to-use-the-studio`, `guides/ranking-video-ideas`, `guides/ranking-video-script-template`, `guides/prepare-clips-for-a-ranking-video`, `guides/ranking-video-fonts-and-titles`, `guides/text-placement-safe-zones`, `guides/video-export-troubleshooting`, `tools/ranking-video-timing-planner`, `privacy`, `about`, `contact`, `changelog`],
    Qi = {
        title: `Ranking Video Script Template & Hooks | rankter`,
        description: `Plan a Top 5 or Top 10 video with a copyable script worksheet, example hooks, clip captions and a timing plan — then build your ranking in rankter.`,
        h1: `A ranking video script template from hook to final reveal`,
        lead: `Prepare your title, clip order, rank labels and footage before you open an editor. Copy the worksheet below, fill it in, and your ranking video is halfway made.`,
        blocks: [{
            kind: `prose`,
            paragraphs: [`A ranking video is easy to film and easy to fumble — the difference is planning. Before you touch the studio, decide three things: the theme, the order (what earns #1), and the on-screen label for each rank. This worksheet captures all of it in one table you can copy into any notes app.`, `Everything here is a planning tool, not an algorithmic rule. There is no “correct” length or clip count — a tight Top 5 and a longer Top 10 both work. Use the timing plan as a starting point and adjust to your footage.`]
        }, {
            kind: `table`,
            heading: `The worksheet`,
            columns: [`Rank`, `Play position`, `Source clip`, `On-screen label`, `Spoken note (optional)`, `Duration`],
            rows: [
                [`#1`, `5th (reveal last)`, `clip-a.mp4`, `Your best label here`, `Optional voiceover line`, `7s`],
                [`#2`, `1st`, `clip-b.mp4`, `…`, `…`, `6s`],
                [`#3`, `4th`, `clip-c.mp4`, `…`, `…`, `5s`],
                [`#4`, `2nd`, `clip-d.mp4`, `…`, `…`, `5s`],
                [`#5`, `3rd`, `clip-e.mp4`, `…`, `…`, `5s`]
            ],
            note: `Rank is the position on the list; play position is the order clips appear in the video. In rankter these are independent — Shuffle changes play order while ranks stay attached, so you can reveal the ranking out of order for suspense.`
        }, {
            kind: `prose`,
            heading: `A filled-in Top 5 example`,
            paragraphs: [`Theme: “Five snacks from one taste test.” Ranking criterion: flavour and texture, scored consistently. Title: “I ranked 5 snacks so you don’t have to.” Reveal #1 last, and lead the video with #3 so it opens on a strong-but-not-best moment.`]
        }, {
            kind: `steps`,
            heading: `Ten hooks you can adapt`,
            ordered: !1,
            items: [`“One of these surprised everyone.”`, `“#1 wasn’t even close.”`, `“I was wrong about number three.”`, `“The smallest one won.”`, `“You’ll disagree with #2.”`, `“Save this before it’s gone.”`, `“Ranked worst to best — stay for the end.”`, `“Nobody guesses #1.”`, `“This took way too long to decide.”`, `“Which would you put at the top?”`]
        }, {
            kind: `prose`,
            heading: `A 30-second timing plan`,
            paragraphs: [`Aim for exactly 30 seconds: a 2-second cover card plus five clips lasting 5, 5, 5, 6 and 7 seconds (save the longest for #1). These are planning choices, not an algorithmic recommendation — a Short can run up to three minutes if your content earns it.`, `Trim clip lengths BEFORE you import. The studio has no trimming control, so a clip plays for its full length (up to about 60 seconds per source clip). Prepare each file to the duration you want in the plan above.`]
        }, {
            kind: `callout`,
            tone: `note`,
            text: `rankter does not generate scripts, synthesize voiceovers, or transcribe speech. The on-screen labels are text you type per clip; any spoken commentary must already be recorded into your footage. Exports are free with no forced watermark (you can add your own optional watermark text).`
        }],
        faqs: [{
            q: `Do I need to write a full script?`,
            a: `No. Most ranking videos need only a title, a one-line label per rank, and a play order. The worksheet captures exactly that; a spoken script is optional and only useful if you record voiceover separately.`
        }, {
            q: `What’s the difference between the label and subtitles?`,
            a: `The label is the text you type for each clip in rankter, shown in the numbered list. Subtitles for spoken words are separate and are not generated by rankter — add them in your recording or another tool.`
        }, {
            q: `How long should each clip be?`,
            a: `Whatever the moment needs, up to about 60 seconds per source clip. For a snappy Short, 5–7 seconds each keeps the countdown moving. Trim before importing, since the studio plays each clip in full.`
        }],
        related: [{
            label: `30 ranking video ideas`,
            to: `guides/ranking-video-ideas`
        }, {
            label: `How to make a Top 5 ranking video`,
            to: `how-to-make-a-top-5-video`
        }, {
            label: `Top 10 video maker`,
            to: `top-10-video-maker`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    $i = {
        title: `30 Ranking Video Ideas for Shorts, TikTok & Reels | rankter`,
        description: `Find ranking video ideas for gaming, food, travel, pets and products — with sample hooks, ranking criteria and clips to film for your next Top 5 or Top 10.`,
        h1: `30 ranking video ideas you can film yourself`,
        lead: `Stuck on what to rank? Here are 30 ideas across five niches, each with a hook, what makes something rank higher, and the clips you’d film. Pick one, gather your clips, and build it in the studio.`,
        blocks: [{
            kind: `prose`,
            paragraphs: [`The best ranking videos rank things you actually have footage of — your gameplay, your taste test, your trip. Each idea below pairs a hook (the first line that stops the scroll) with a clear ranking criterion (so the order feels earned) and a short shot list. Keep the criterion honest and consistent, save your best for #1, and let each clip’s on-screen label tell viewers why it placed.`, `Use these as starting points, not scripts. When you’ve picked one, the script worksheet turns it into clip order, labels and a timing plan.`]
        }, {
            kind: `table`,
            heading: `Gaming`,
            columns: [`Idea`, `Ranks by`, `Example hook`, `Clips to film`],
            rows: [
                [`Hardest saves this season`, `Difficulty + impact on the game`, `“My hardest save wasn’t the winning one”`, `5 clutch defensive clips`],
                [`Best plays of the month`, `Skill + outcome`, `“#1 still doesn’t feel real”`, `5 highlight clips`],
                [`Funniest fails`, `How badly it went`, `“I can’t believe #1 happened”`, `5 fail clips`],
                [`Rarest wins or drops`, `Rarity`, `“Took 200 hours for #1”`, `5 loot / win clips`],
                [`Clutch 1v1s`, `Pressure + the win`, `“Down to the last second”`, `5 duel clips`],
                [`Best map positions`, `Advantage it gave me`, `“Nobody expects #1”`, `5 positioning clips`]
            ]
        }, {
            kind: `table`,
            heading: `Food`,
            columns: [`Idea`, `Ranks by`, `Example hook`, `Clips to film`],
            rows: [
                [`Snacks from one taste test`, `Flavour + texture, scored the same way`, `“One of these surprised everyone”`, `5 tasting clips`],
                [`Fast-food fries`, `Crispiness + seasoning`, `“#1 wasn’t the famous one”`, `5 close-up clips`],
                [`Homemade vs store-bought`, `Taste, blind`, `“Homemade lost one round”`, `5 side-by-side clips`],
                [`A week of coffee orders`, `Taste + how it hit`, `“I ranked every coffee this week”`, `5 cup clips`],
                [`Cheap eats near me`, `Value for money`, `“$3 beat $15”`, `5 meal clips`],
                [`Breakfasts ranked`, `How full it kept me`, `“#1 got me to lunch”`, `5 plate clips`]
            ]
        }, {
            kind: `table`,
            heading: `Travel`,
            columns: [`Idea`, `Ranks by`, `Example hook`, `Clips to film`],
            rows: [
                [`Moments from my trip`, `A stated personal preference`, `“The smallest stop was my favourite”`, `5 travel clips`],
                [`City viewpoints`, `Wow factor`, `“#1 stopped me mid-step”`, `5 viewpoint clips`],
                [`Street foods I tried`, `Taste + surprise`, `“I’d fly back just for #1”`, `5 food-stall clips`],
                [`Places I stayed`, `Comfort + value`, `“#1 cost the least”`, `5 room clips`],
                [`Hikes ranked`, `Payoff vs effort`, `“Worth every step”`, `5 trail clips`],
                [`Beaches ranked`, `Water + how busy`, `“#1 was almost empty”`, `5 beach clips`]
            ]
        }, {
            kind: `table`,
            heading: `Pets`,
            columns: [`Idea`, `Ranks by`, `Example hook`, `Clips to film`],
            rows: [
                [`Funniest moments`, `How much I laughed`, `“#1 gets me every time”`, `5 pet clips`],
                [`Best tricks`, `Difficulty to teach`, `“Took months to teach #1”`, `5 trick clips`],
                [`Naughtiest moments`, `Chaos caused`, `“#1 cost me a couch”`, `5 mischief clips`],
                [`Cutest naps`, `Pure cuteness`, `“You’ll rewatch #1”`, `5 nap clips`],
                [`Reactions to a new toy`, `Excitement level`, `“#1 lost its mind”`, `5 reaction clips`],
                [`Zoomies ranked`, `Speed + chaos`, `“#1 broke the sound barrier”`, `5 run clips`]
            ]
        }, {
            kind: `table`,
            heading: `Products & tech`,
            columns: [`Idea`, `Ranks by`, `Example hook`, `Clips to film`],
            rows: [
                [`Gadgets I use daily`, `Usefulness`, `“#1 I can’t live without”`, `5 product clips`],
                [`Best budget buys`, `Value`, `“#1 was $10”`, `5 unboxing / demo clips`],
                [`Desk setup upgrades`, `Impact on my day`, `“#1 changed everything”`, `5 desk clips`],
                [`Apps that save time`, `Minutes saved`, `“#1 saves me an hour”`, `5 screen recordings`],
                [`Kitchen tools ranked`, `How often I reach for it`, `“#1 earns its drawer space”`, `5 tool clips`],
                [`Worst purchases`, `Regret level`, `“Don’t buy #1”`, `5 product clips`]
            ]
        }, {
            kind: `callout`,
            tone: `tip`,
            text: `Keep the video about MAKING a ranking of your own footage — not a generic “best games/movies” list, which pulls a different audience. Once you’ve chosen an idea, plan the order and labels with the script worksheet, then make the ranking with your own clips in the studio.`
        }],
        faqs: [{
            q: `How many clips do I need per idea?`,
            a: `Five is the sweet spot for a Top 5, but there’s no fixed limit — add as many as your ranking needs and the numbering adjusts. Film a bit more than you need so you can drop the weakest.`
        }, {
            q: `What makes an idea rank well?`,
            a: `A criterion you can apply the same way to every clip (difficulty, taste, value, how much it made you laugh). If viewers can predict your #1, tighten the criterion or pick a less obvious theme.`
        }, {
            q: `Do these work for TikTok, Reels and Shorts?`,
            a: `Yes. rankter exports one vertical 1080×1920 MP4 that fits all three. Pick the idea, build the ranking, and post the same file to each.`
        }],
        related: [{
            label: `Ranking video script template`,
            to: `guides/ranking-video-script-template`
        }, {
            label: `How to make a Top 5 ranking video`,
            to: `how-to-make-a-top-5-video`
        }, {
            label: `Make this ranking with your own clips`,
            to: ``
        }]
    },
    ea = {
        title: `Ranking Video Export Not Working? Fixes & Troubleshooting | rankter`,
        description: `Fix rankter export problems: “browser can’t export”, stuck progress, clips that won’t import, missing audio and downloads that don’t appear — with the cause behind each.`,
        h1: `Export troubleshooting: fix stuck, failed or silent exports`,
        lead: `Most export problems come down to four things: the browser, a background tab, a clip the browser can’t decode, or audio. Find your symptom in the table, then read the matching section for the fix.`,
        blocks: [{
            kind: `prose`,
            heading: `How export works (and why it matters for fixing it)`,
            paragraphs: [`rankter builds your video on your own device — nothing is uploaded. When you press Export MP4, the studio first mixes the audio from all your clips into one track, then plays each clip through in order, draws every frame with your title, rank labels and captions on top, and encodes it with your browser’s built-in WebCodecs video encoder. The finished MP4 (1080×1920, 30fps, H.264) is assembled in memory and downloaded as rankter-<number>.mp4.`, `Two consequences explain most problems. First, export depends on browser features that only some browsers have. Second, because the studio plays your clips to capture them, an export takes roughly as long as the finished video — and it needs the tab to stay visible while it runs.`]
        }, {
            kind: `table`,
            heading: `Quick reference`,
            columns: [`Symptom`, `Most likely cause`, `Fix`],
            rows: [
                [`“Your browser can’t export video”`, `Browser lacks WebCodecs video/audio encoding`, `Use an up-to-date Chrome or Edge on desktop`],
                [`Export button is greyed out`, `No clips added, or an export is already running`, `Add a clip, or wait for the current export`],
                [`Progress bar stops moving`, `Tab was hidden, minimized or switched away from`, `Keep the rankter tab in front until it finishes`],
                [`“Could not decode a clip for export.”`, `A clip the browser can’t play back`, `Re-save that clip as an H.264 MP4, or remove it`],
                [`Clip rejected when adding it`, `Wrong format, over 500 MB, over 60 s, or unreadable codec`, `See “A clip won’t import” below`],
                [`Exported video has no sound`, `“Remove audio” is on, or the clips have no readable audio`, `Turn the toggle off; check the source clips`],
                [`“Done!” but no file appeared`, `Browser blocked or redirected the download`, `Check your downloads list and site download permission`]
            ]
        }, {
            kind: `prose`,
            heading: `“Your browser can’t export video”`,
            paragraphs: [`The studio checks for the browser features export needs — WebCodecs video and audio encoders, VideoFrame and OffscreenCanvas — and shows this message instead of the Export button when any are missing. Editing and preview still work; only the export step is blocked.`, `Fix: open rankter in the latest Google Chrome or Microsoft Edge on a desktop or laptop and export from there. rankter is built and tested for Chromium-based browsers. If you’re already in Chrome or Edge, update it (Settings → About) and restart the browser. Your project is saved in the browser you built it in, so if you switch browsers you’ll need to add your clips again.`]
        }, {
            kind: `prose`,
            heading: `The export is stuck or very slow`,
            paragraphs: [`Export captures each clip by playing it, frame by frame, as it decodes. Browsers stop delivering video frames to hidden pages to save power, so if you switch tabs, minimize the window or let the screen lock, the progress bar can freeze until you come back.`]
        }, {
            kind: `steps`,
            ordered: !0,
            items: [`Keep the rankter tab visible and in front for the whole export. It’s fine to look at another window beside it, but don’t minimize it or switch tabs in the same window.`, `Expect the video phase to take about as long as the finished video. A 45-second countdown takes roughly 45 seconds, plus a few seconds for audio and finalizing. Slower computers can take longer, since the studio pauses playback whenever the encoder falls behind.`, `If the progress bar hasn’t moved for more than a minute while the tab is visible, reload the page. Your clips and settings are restored automatically from your browser’s storage, so you can export again straight away.`, `Still stuck? Close other heavy tabs and apps to free memory, then try again. The whole video is built in memory before it downloads, so long exports need more free RAM.`]
        }, {
            kind: `prose`,
            heading: `The export failed with an error message`,
            paragraphs: [`“Could not decode a clip for export.” means the browser couldn’t open one of your clips for playback during export, even though it imported earlier. Re-save that clip as a standard H.264 MP4 (most phone and desktop editors can do this) and replace it, or remove it to find which clip is the problem.`, `“Could not load the cover image.” refers to the optional cover/thumbnail card. Remove the cover and add the image again, or try a PNG or JPEG.`, `Any other error usually comes from the browser’s video encoder. Close other tabs, update the browser, and try again. If it keeps failing, toggling hardware acceleration can help: in Chrome or Edge, open Settings → System and switch “Use graphics/hardware acceleration when available” the other way, restart the browser and export again.`]
        }, {
            kind: `prose`,
            heading: `A clip won’t import`,
            paragraphs: [`The studio checks each clip as you add it and tells you why it was rejected:`]
        }, {
            kind: `steps`,
            ordered: !1,
            items: [`“…is not a supported video type.” — rankter accepts MP4, MOV, WebM and M4V files. Convert other formats (AVI, MKV, WMV, GIF) to MP4 first.`, `“…is over the 500 MB limit.” — each clip can be up to 500 MB. Trim the clip or export it at a lower bitrate before adding it. Ranking clips are usually a few seconds long, so trimming is the better fix.`, `“…is longer than 60 seconds.” — each source clip can be up to about 60 seconds. Trim it before importing; the studio plays every clip in full. Some screen recordings (especially WebM files) are saved without a duration, and these are reported as too long too — re-saving them as MP4 fixes it.`, `“…could not be read. Try a different file.” — the browser can’t decode the video codec inside the file. Common causes are HEVC/H.265 video on computers without HEVC decoding support, and professional codecs like ProRes. Re-export the clip as H.264 MP4. On an iPhone, Settings → Camera → Formats → “Most Compatible” records H.264 from then on.`]
        }, {
            kind: `prose`,
            heading: `The exported video has no sound`,
            paragraphs: [`Check the “Remove audio” switch in the Export panel first — when it’s on, the video is exported silent on purpose.`, `If it’s off, each clip contributes its own audio. A clip with no audio track, or with audio the browser can’t decode, plays silently for its slot while the rest of the video keeps its sound. If every clip is silent in the export, open the originals in a media player to confirm they have audio.`, `rankter exports AAC audio, the most widely compatible format. A few Chromium builds (for example some Linux builds without proprietary codecs) can’t encode AAC, so the studio falls back to Opus audio inside the MP4. Some players and phone apps don’t play Opus-in-MP4 and will show the video without sound. Exporting from the official Chrome or Edge avoids this.`]
        }, {
            kind: `prose`,
            heading: `It said “Done!” but no file downloaded`,
            paragraphs: [`The file is saved by your browser’s normal download mechanism, named rankter- followed by a number, ending in .mp4. Open your browser’s downloads list (Ctrl+J on Windows and Linux, ⌘+Shift+J in Chrome on Mac) to find it or see whether it was blocked.`, `If your browser asks where to save each file, the save dialog may be hidden behind the window. If the download was blocked, allow downloads for rankter.app in the site settings (click the icon left of the address bar) and export again.`]
        }, {
            kind: `callout`,
            tone: `tip`,
            text: `Reloading is safe. rankter keeps your current project — clips, order, captions and styling — in your browser’s storage on this device, so a refresh after a failed export won’t lose your work.`
        }, {
            kind: `prose`,
            heading: `Still not working?`,
            paragraphs: [`Email us with your browser and version, your operating system, what you did and the exact message you saw, and the number, length and format of your clips. The contact page has the address and a short checklist. You don’t need to send your footage.`]
        }],
        faqs: [{
            q: `Why does exporting take as long as the video itself?`,
            a: `The studio captures each clip by playing it through and drawing your overlays on every frame, so the video phase runs at about real time. That keeps everything on your device — nothing is uploaded to a server for rendering.`
        }, {
            q: `Does exporting upload my clips anywhere?`,
            a: `No. Decoding, compositing and encoding all happen in your browser, and the finished MP4 is downloaded straight from memory to your device.`
        }, {
            q: `Can I export in 4K?`,
            a: `Not at the moment. Exports are 1080×1920 at 30fps, which matches the vertical format TikTok, Reels and YouTube Shorts display.`
        }, {
            q: `How big will the exported file be?`,
            a: `The HD export targets about 12 Mbps of video plus 128 kbps of audio — roughly 1.5 MB per second, or around 90 MB for a one-minute video. Simple footage often comes out smaller.`
        }, {
            q: `Can I export on my phone?`,
            a: `rankter is designed for Chrome and Edge on desktop. A mobile browser may work if it supports the same video encoding features, but phones have less memory, so longer exports are more likely to fail. If export fails on your phone, try a computer.`
        }],
        related: [{
            label: `Ranking video timing planner`,
            to: `tools/ranking-video-timing-planner`
        }, {
            label: `Ranking video script template`,
            to: `guides/ranking-video-script-template`
        }, {
            label: `Contact`,
            to: `contact`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    ta = {
        title: `Ranking Video Timing Planner — Clip Length Calculator | rankter`,
        description: `Plan how long each clip should be for a Top 5 or Top 10 that hits your target length. Free clip-length calculator for TikTok, Reels and Shorts.`,
        h1: `Ranking video timing planner`,
        lead: `Enter your clip count and a target length, and get a per-clip duration plan that adds up exactly. Trim each clip to plan before you import.`,
        blocks: [{
            kind: `prose`,
            paragraphs: [`Ranking videos live or die on pacing. Too long and viewers drop before #1; too short and the countdown has no room to breathe. Because rankter plays each clip in full (there’s no trimming in the studio), the time to decide clip lengths is before you import — so cut each source clip to the length the planner suggests.`]
        }],
        faqs: [{
            q: `How long should each clip be?`,
            a: `Whatever hits your target total divided across your ranks — the planner does the math. As a rule of thumb, 5–7 seconds per clip keeps a Short moving. Each source clip can run up to about 60 seconds.`
        }, {
            q: `What is the “build-up to #1” option?`,
            a: `It gives your #1 clip a little more time and trims the lower ranks slightly, so the payoff lands with more room. Equal splits the time evenly instead. Both sum to your exact target.`
        }, {
            q: `Is there a best video length?`,
            a: `No — length depends on your footage and platform. Shorts allow up to three minutes, but shorter countdowns tend to hold attention. Treat the plan as a starting point, not a rule.`
        }],
        related: [{
            label: `Ranking video script template`,
            to: `guides/ranking-video-script-template`
        }, {
            label: `30 ranking video ideas`,
            to: `guides/ranking-video-ideas`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    na = {
        title: `Ranking Video Guides | rankter`,
        description: `Practical guides for planning and making ranking videos — scripts, hooks, timing and layout — then build yours in rankter’s free browser studio.`,
        h1: `Ranking video guides`,
        lead: `Practical guides for planning and making ranking videos, written from building and testing the format in rankter. Pick one below, or jump straight into the free studio.`,
        blocks: [{
            kind: `prose`,
            paragraphs: [`New to rankter? Start with the studio walkthrough, which covers every control with screenshots. Then plan your video with the ideas list, the script worksheet and the timing planner, prepare your clips, and use the fonts and safe-zone guides to get the look right. If an export misbehaves, the troubleshooting guide covers every error message.`]
        }],
        related: [{
            label: `Ranking video maker`,
            to: `ranking-video-maker`
        }, {
            label: `How to make a Top 5 ranking video`,
            to: `how-to-make-a-top-5-video`
        }, {
            label: `What’s new in rankter`,
            to: `changelog`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    ra = {
        title: `Privacy Policy | rankter`,
        description: `How rankter handles your data: your clips stay on your device, plus the analytics and advertising cookies used on rankter.app and how to control them.`,
        h1: `Privacy policy`,
        lead: `rankter is built so your footage never leaves your device. This page explains what data the website itself does collect — through analytics, advertising and hosting — and the choices you have.`,
        blocks: [{
            kind: `prose`,
            heading: `Who we are`,
            paragraphs: [`rankter (rankter.app) is a free, browser-based ranking video maker run by the rankter team. For any privacy question or request, email ${xi}.`]
        }, {
            kind: `prose`,
            heading: `Your clips and projects stay on your device`,
            paragraphs: [`The studio runs entirely in your browser. The videos you add, your titles, captions and styling, and the MP4 you export are processed on your own device and are never uploaded to us or to anyone else.`, `So a page refresh doesn’t lose your work, the studio saves your current project (the clip files and your settings) in your browser’s IndexedDB storage on this device. It stays there until you remove the clips or clear this site’s data in your browser settings.`]
        }, {
            kind: `prose`,
            heading: `Other data stored in your browser`,
            paragraphs: [`We keep a few small values in your browser’s local and session storage: the language you chose, a flag that stops the automatic language redirect from repeating, and which guide or page sent you to the studio (cleared when you close the tab). These are needed for the site to work as you’d expect.`]
        }, {
            kind: `prose`,
            heading: `Analytics`,
            paragraphs: [`We use Google Analytics 4 to understand how the site is used, for example which pages people read and whether exports succeed. Google Analytics sets cookies (such as _ga) and collects information like the pages you visit, your browser and device type, approximate location derived from your IP address, and referring site.`, `We also send a few events of our own: when you open the studio from a guide, add your first clip, and start, finish or fail an export. These events carry only coarse details — the language, the export resolution, the number of clips and a broad error type. They never include your footage, file names, titles, captions or any other project content.`]
        }, {
            kind: `prose`,
            heading: `Advertising`,
            paragraphs: [`rankter is free and may show ads served by Google AdSense to cover its costs. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website and other websites.`, `Google’s use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites on the internet. You can opt out of personalized advertising in Google’s Ads Settings, and opt out of some third-party vendors’ use of cookies for personalized advertising at aboutads.info. If you opt out, you may still see ads, but they won’t be personalized.`]
        }, {
            kind: `prose`,
            heading: `Your consent choices`,
            paragraphs: [`Where the law requires it — including in the European Economic Area, the United Kingdom and Switzerland — we ask for your consent before using cookies for advertising and analytics, through a consent message shown when you first visit. You can change or withdraw your choice at any time from the privacy settings link on the site, or by clearing this site’s cookies in your browser.`]
        }, {
            kind: `prose`,
            heading: `Hosting`,
            paragraphs: [`The site is hosted on Cloudflare Pages. Like any web host, Cloudflare processes technical data such as your IP address and browser details to deliver the pages and protect the site from abuse. rankter has no accounts and no server-side database, so we hold no profile about you.`]
        }, {
            kind: `links`,
            heading: `Third-party policies and controls`,
            items: [{
                label: `How Google uses information from sites that use its services`,
                href: `https://policies.google.com/technologies/partner-sites`
            }, {
                label: `Google Ads Settings (personalized ads opt-out)`,
                href: `https://adssettings.google.com/`
            }, {
                label: `aboutads.info consumer choice (third-party vendors)`,
                href: `https://optout.aboutads.info/`
            }, {
                label: `Google Privacy Policy`,
                href: `https://policies.google.com/privacy`
            }, {
                label: `Cloudflare Privacy Policy`,
                href: `https://www.cloudflare.com/privacypolicy/`
            }]
        }, {
            kind: `prose`,
            heading: `Your rights`,
            paragraphs: [`Depending on where you live, you may have the right to access, correct, delete or object to the processing of your personal data, and to complain to your local data protection authority. Because we don’t run accounts, most data about your visit is held by Google and Cloudflare — the links above explain how to exercise your rights with them. For anything else, email us and we’ll help.`]
        }, {
            kind: `prose`,
            heading: `Children`,
            paragraphs: [`rankter is not directed at children under 13, and we do not knowingly collect their personal data.`]
        }, {
            kind: `prose`,
            heading: `Changes to this policy`,
            paragraphs: [`If this policy changes, we’ll update it on this page and change the date below.`]
        }],
        related: [{
            label: `About rankter`,
            to: `about`
        }, {
            label: `Contact`,
            to: `contact`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    ia = {
        title: `About rankter | Free Ranking Video Maker`,
        description: `rankter is a free, browser-based tool for making Top 5 and Top 10 ranking videos for TikTok, Reels and Shorts — no uploads, your clips stay on your device.`,
        h1: `About rankter`,
        lead: `rankter is a free tool for making ranking videos — the “Top 5” and “Top 10” countdowns you see on TikTok, Instagram Reels and YouTube Shorts — without installing an editor or uploading your footage anywhere.`,
        blocks: [{
            kind: `prose`,
            heading: `What it does`,
            paragraphs: [`You add your clips, drag them into rank order, style a title and the rank list, and export a vertical 1080×1920 MP4 at 30fps with every overlay burned in. Countdown videos usually take a full editor and a lot of fiddly keyframing. rankter is built for that one format, so it takes minutes instead.`]
        }, {
            kind: `prose`,
            heading: `How it works`,
            paragraphs: [`Everything happens in your browser. rankter decodes, composites and encodes the video on your own device using the browser’s built-in WebCodecs video encoder, so your clips are never uploaded. That makes it fast and private, but it means exporting needs a Chromium-based browser such as Google Chrome or Microsoft Edge. Other browsers can open the studio and will show a clear message if they can’t export.`]
        }, {
            kind: `prose`,
            heading: `Free to use`,
            paragraphs: [`HD export is free, with no sign-up and no forced watermark — the only watermark ever added is optional text you type yourself. The site is supported by advertising, placed outside the editing workspace so an ad never covers the studio while you work. See the privacy policy for how ads and analytics use cookies.`]
        }, {
            kind: `prose`,
            heading: `Guides and tools`,
            paragraphs: [`Beyond the studio, we publish practical guides for planning and making ranking videos: a walkthrough of every studio control, idea lists, a script and hook worksheet, clip preparation, fonts and title styling, text placement for each platform, export troubleshooting, and a timing planner that works out how long each clip should run. They’re written by the rankter team from building and testing the format, and illustrated with frames rendered by the studio itself.`, `We keep a dated changelog of what changes on the site and in the studio.`]
        }, {
            kind: `prose`,
            heading: `Get in touch`,
            paragraphs: [`Found a bug, have a feature idea, or want to tell us about a video you made? Email ${xi} — we read everything.`]
        }],
        related: [{
            label: `Ranking video guides`,
            to: `guides`
        }, {
            label: `What’s new in rankter`,
            to: `changelog`
        }, {
            label: `Contact`,
            to: `contact`
        }, {
            label: `Privacy policy`,
            to: `privacy`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    aa = {
        title: `Contact rankter`,
        description: `Contact the rankter team with bug reports, feature requests, privacy questions or partnership enquiries.`,
        h1: `Contact us`,
        lead: `The quickest way to reach the rankter team is email. We aim to reply within a few working days.`,
        blocks: [{
            kind: `links`,
            heading: `Email`,
            items: [{
                label: xi,
                href: `mailto:${xi}`
            }]
        }, {
            kind: `steps`,
            heading: `What to include in a bug report`,
            ordered: !1,
            items: [`Your browser and version (for example Chrome 140 on Windows 11).`, `What you did and what happened instead, including any error message the studio showed.`, `The number of clips and their rough length and format (for example five 8-second MP4s from an iPhone).`]
        }, {
            kind: `callout`,
            tone: `note`,
            text: `Please don’t attach your private footage unless we ask — rankter never needs your clips to diagnose most problems, and the studio never uploads them.`
        }, {
            kind: `prose`,
            heading: `Privacy requests`,
            paragraphs: [`For questions about data, cookies or your privacy rights, email the same address and mention “privacy” in the subject line. The privacy policy explains what the site collects.`]
        }],
        related: [{
            label: `About rankter`,
            to: `about`
        }, {
            label: `Privacy policy`,
            to: `privacy`
        }, {
            label: `Open the free studio`,
            to: ``
        }]
    },
    oa = {
        guides: {
            path: `guides`,
            type: `index`,
            author: `The rankter team`,
            updated: `2026-11-13`,
            content: {
                en: na
            }
        },
        "guides/how-to-use-the-studio": {
            path: `guides/how-to-use-the-studio`,
            type: `guide`,
            author: `The rankter team`,
            reviewer: `The rankter team`,
            updated: `2026-11-13`,
            content: {
                en: Ki
            }
        },
        "guides/prepare-clips-for-a-ranking-video": {
            path: `guides/prepare-clips-for-a-ranking-video`,
            type: `guide`,
            author: `The rankter team`,
            reviewer: `The rankter team`,
            updated: `2026-11-13`,
            content: {
                en: V
            }
        },
        "guides/ranking-video-fonts-and-titles": {
            path: `guides/ranking-video-fonts-and-titles`,
            type: `guide`,
            author: `The rankter team`,
            reviewer: `The rankter team`,
            updated: `2026-11-13`,
            content: {
                en: Ji
            }
        },
        "guides/text-placement-safe-zones": {
            path: `guides/text-placement-safe-zones`,
            type: `guide`,
            author: `The rankter team`,
            reviewer: `The rankter team`,
            updated: `2026-11-13`,
            content: {
                en: Yi
            }
        },
        "guides/ranking-video-ideas": {
            path: `guides/ranking-video-ideas`,
            type: `guide`,
            author: `The rankter team`,
            reviewer: `The rankter team`,
            updated: `2026-09-28`,
            content: {
                en: $i
            }
        },
        "guides/ranking-video-script-template": {
            path: `guides/ranking-video-script-template`,
            type: `guide`,
            author: `The rankter team`,
            reviewer: `The rankter team`,
            updated: `2026-09-28`,
            content: {
                en: Qi
            }
        },
        "guides/video-export-troubleshooting": {
            path: `guides/video-export-troubleshooting`,
            type: `guide`,
            author: `The rankter team`,
            reviewer: `The rankter team`,
            updated: `2026-10-18`,
            content: {
                en: ea
            }
        },
        "tools/ranking-video-timing-planner": {
            path: `tools/ranking-video-timing-planner`,
            type: `tool`,
            author: `The rankter team`,
            updated: `2026-09-28`,
            content: {
                en: ta
            }
        },
        privacy: {
            path: `privacy`,
            type: `page`,
            author: `The rankter team`,
            updated: `2026-10-18`,
            content: {
                en: ra
            }
        },
        about: {
            path: `about`,
            type: `page`,
            author: `The rankter team`,
            updated: `2026-11-13`,
            content: {
                en: ia
            }
        },
        contact: {
            path: `contact`,
            type: `page`,
            author: `The rankter team`,
            updated: `2026-10-18`,
            content: {
                en: aa
            }
        },
        changelog: {
            path: `changelog`,
            type: `page`,
            author: `The rankter team`,
            updated: `2026-11-13`,
            content: {
                en: Xi
            }
        }
    },
    sa = [`about`, `contact`, `privacy`, `changelog`];

function ca(e) {
    return Object.keys(oa[e].content)
}

function la(e, t) {
    return oa[e].content[t]
}

function ua() {
    return Zi.flatMap(e => ca(e).map(t => ({
        slug: e,
        lang: t
    })))
}

function da(e) {
    return Zi.filter(e => oa[e].type !== `index` && oa[e].type !== `page`).map(t => ({
        slug: t,
        content: la(t, e)
    })).filter(e => !!e.content)
}

function fa(e, t) {
    let n = t.replace(/^\/+/, ``).replace(/\/+$/, ``);
    return Zi.includes(n) && !!la(n, e)
}

function pa(e) {
    let t = e.replace(/^\/+/, ``).replace(/\/+$/, ``);
    return Zi.includes(t)
}
var ma = e => {
        let t, n = new Set,
            r = (e, r) => {
                let i = typeof e == `function` ? e(t) : e;
                if (!Object.is(i, t)) {
                    let e = t;
                    t = r ? ? (typeof i != `object` || !i) ? i : Object.assign({}, t, i), n.forEach(n => n(t, e))
                }
            },
            i = () => t,
            a = {
                setState: r,
                getState: i,
                getInitialState: () => o,
                subscribe: e => (n.add(e), () => n.delete(e)),
                destroy: () => {
                    n.clear()
                }
            },
            o = t = e(r, i, a);
        return a
    },
    ha = e => e ? ma(e) : ma,
    ga = o((e => {
        var t = u();

        function n(e, t) {
            return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t
        }
        var r = typeof Object.is == `function` ? Object.is : n,
            i = t.useState,
            a = t.useEffect,
            o = t.useLayoutEffect,
            s = t.useDebugValue;

        function c(e, t) {
            var n = t(),
                r = i({
                    inst: {
                        value: n,
                        getSnapshot: t
                    }
                }),
                c = r[0].inst,
                u = r[1];
            return o(function() {
                c.value = n, c.getSnapshot = t, l(c) && u({
                    inst: c
                })
            }, [e, n, t]), a(function() {
                return l(c) && u({
                    inst: c
                }), e(function() {
                    l(c) && u({
                        inst: c
                    })
                })
            }, [e]), s(n), n
        }

        function l(e) {
            var t = e.getSnapshot;
            e = e.value;
            try {
                var n = t();
                return !r(e, n)
            } catch {
                return !0
            }
        }

        function d(e, t) {
            return t()
        }
        var f = typeof window > `u` || window.document === void 0 || window.document.createElement === void 0 ? d : c;
        e.useSyncExternalStore = t.useSyncExternalStore === void 0 ? f : t.useSyncExternalStore
    })),
    _a = o(((e, t) => {
        t.exports = ga()
    })),
    va = o((e => {
        var t = u(),
            n = _a();

        function r(e, t) {
            return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t
        }
        var i = typeof Object.is == `function` ? Object.is : r,
            a = n.useSyncExternalStore,
            o = t.useRef,
            s = t.useEffect,
            c = t.useMemo,
            l = t.useDebugValue;
        e.useSyncExternalStoreWithSelector = function(e, t, n, r, u) {
            var d = o(null);
            if (d.current === null) {
                var f = {
                    hasValue: !1,
                    value: null
                };
                d.current = f
            } else f = d.current;
            d = c(function() {
                function e(e) {
                    if (!a) {
                        if (a = !0, o = e, e = r(e), u !== void 0 && f.hasValue) {
                            var t = f.value;
                            if (u(t, e)) return s = t
                        }
                        return s = e
                    }
                    if (t = s, i(o, e)) return t;
                    var n = r(e);
                    return u !== void 0 && u(t, n) ? (o = e, t) : (o = e, s = n)
                }
                var a = !1,
                    o, s, c = n === void 0 ? null : n;
                return [function() {
                    return e(t())
                }, c === null ? void 0 : function() {
                    return e(c())
                }]
            }, [t, n, r, u]);
            var p = a(e, d[0], d[1]);
            return s(function() {
                f.hasValue = !0, f.value = p
            }, [p]), l(p), p
        }
    })),
    ya = c(o(((e, t) => {
        t.exports = va()
    }))(), 1),
    {
        useDebugValue: ba
    } = b.default,
    {
        useSyncExternalStoreWithSelector: xa
    } = ya.default,
    Sa = e => e;

function Ca(e, t = Sa, n) {
    let r = xa(e.subscribe, e.getState, e.getServerState || e.getInitialState, t, n);
    return ba(r), r
}
var wa = e => {
        let t = typeof e == `function` ? ha(e) : e,
            n = (e, n) => Ca(t, e, n);
        return Object.assign(n, t), n
    },
    Ta = e => e ? wa(e) : wa,
    Ea = 0,
    Da = () => `clip-${Date.now().toString(36)}-${Ea++}`,
    Oa = class extends Error {
        kind;
        constructor(e) {
            super(e), this.kind = e
        }
    };

function ka(e) {
    return new Promise((t, n) => {
        let r = URL.createObjectURL(e),
            i = document.createElement(`video`);
        i.preload = `auto`, i.muted = !0, i.playsInline = !0, i.src = r;
        let a = () => {
            i.removeAttribute(`src`), i.load()
        };
        i.addEventListener(`error`, () => {
            URL.revokeObjectURL(r), n(new Oa(`decode`))
        });
        let o = 0,
            s = !1,
            c = e => [Math.min(Math.max(1, e * .15), Math.max(.1, e - .1)), Math.min(e * .5, Math.max(.1, e - .1))];
        i.addEventListener(`loadedmetadata`, () => {
            if (!Number.isFinite(i.duration) || i.duration > 60.5) {
                URL.revokeObjectURL(r), a(), n(new Oa(`tooLong`));
                return
            }
            i.currentTime = c(i.duration)[0]
        });
        let l = (e, t) => {
            let {
                data: n
            } = t.getImageData(0, 0, e.width, e.height), r = 0;
            for (let e = 0; e < n.length; e += 256) r += n[e] + n[e + 1] + n[e + 2];
            return r / (n.length / 256)
        };
        i.addEventListener(`seeked`, () => {
            if (s) return;
            let n = document.createElement(`canvas`),
                u = Math.min(1, 320 / Math.max(1, i.videoWidth));
            n.width = Math.max(1, Math.round(i.videoWidth * u)), n.height = Math.max(1, Math.round(i.videoHeight * u));
            let d = n.getContext(`2d`),
                f = ``;
            if (d) {
                if (d.drawImage(i, 0, 0, n.width, n.height), o === 0 && l(n, d) < 8 && i.duration > 2) {
                    o++, i.currentTime = c(i.duration)[1];
                    return
                }
                f = n.toDataURL(`image/jpeg`, .72)
            }
            s = !0;
            let p = {
                id: Da(),
                file: e,
                url: r,
                thumbnail: f,
                duration: i.duration,
                videoWidth: i.videoWidth,
                videoHeight: i.videoHeight,
                caption: ``,
                rank: 0
            };
            a(), t(p)
        })
    })
}
var Aa = [`video/mp4`, `video/quicktime`, `video/webm`, `video/x-m4v`],
    ja = [`.mp4`, `.mov`, `.webm`, `.m4v`];

function Ma(e) {
    let t = e.name.toLowerCase();
    return Aa.includes(e.type) || ja.some(e => t.endsWith(e)) ? e.size > 524288e3 ? `tooLarge` : null : `badType`
}
var Na = `rankter.source`;

function Pa() {
    if (typeof window > `u`) return null;
    let e = window.gtag;
    return typeof e == `function` ? e : null
}

function Fa(e) {
    if (!(typeof window > `u` || !e)) try {
        sessionStorage.setItem(Na, e)
    } catch {}
}

function Ia() {
    if (typeof window > `u`) return ``;
    try {
        return sessionStorage.getItem(Na) || ``
    } catch {
        return ``
    }
}

function La(e, t = {}) {
    let n = Pa();
    if (!n) return;
    let r = Ia();
    n(`event`, e, { ...r ? {
            content_source: r
        } : {},
        ...t
    })
}
var Ra = `rankter`,
    za = 1,
    Ba = `blobs`,
    Va = `meta`,
    Ha = `project`;

function Ua() {
    return typeof indexedDB < `u`
}

function Wa() {
    return new Promise((e, t) => {
        let n = indexedDB.open(Ra, za);
        n.onupgradeneeded = () => {
            let e = n.result;
            e.objectStoreNames.contains(Ba) || e.createObjectStore(Ba), e.objectStoreNames.contains(Va) || e.createObjectStore(Va)
        }, n.onsuccess = () => e(n.result), n.onerror = () => t(n.error)
    })
}

function Ga(e, t, n) {
    return Wa().then(r => new Promise((i, a) => {
        let o = r.transaction(e, t),
            s = n(o.objectStore(e));
        s.onsuccess = () => i(s.result), s.onerror = () => a(s.error), o.oncomplete = () => r.close()
    }))
}
async function Ka(e, t) {
    if (Ua()) try {
        await Ga(Ba, `readwrite`, n => n.put(t, e))
    } catch {}
}
async function qa(e) {
    if (Ua()) try {
        await Ga(Ba, `readwrite`, t => t.delete(e))
    } catch {}
}
async function Ja(e) {
    if (Ua()) try {
        await Ga(Va, `readwrite`, t => t.put(e, Ha))
    } catch {}
}
async function Ya() {
    if (!Ua()) return null;
    try {
        let e = await Ga(Va, `readonly`, e => e.get(Ha));
        if (!e || e.schema !== 1 || !e.clips ? .length) return e ? {
            snapshot: e,
            blobs: new Map
        } : null;
        let t = new Map;
        for (let n of e.clips) {
            let e = await Ga(Ba, `readonly`, e => e.get(n.id));
            e && t.set(n.id, e)
        }
        return {
            snapshot: e,
            blobs: t
        }
    } catch {
        return null
    }
}
async function Xa() {
    if (Ua()) try {
        await Ga(Ba, `readwrite`, e => e.clear()), await Ga(Va, `readwrite`, e => e.clear())
    } catch {}
}
var Za = {
        text: ``,
        highlightWords: [],
        highlightColor: `#ffd400`,
        font: `Anton`,
        sizePx: 96,
        strokeWidth: 8,
        strokeColor: `#000000`,
        color: `#ffffff`
    },
    Qa = {
        font: `Rubik`,
        sizePx: 40,
        color: `#ffffff`,
        activeColor: `#ffd400`,
        topPct: 24,
        lineGap: 10,
        rainbowNumbers: !0,
        numberColor: `#ffd400`
    },
    $a = {
        videoHeightPct: 62,
        videoPosYPct: 100,
        backgroundColor: `#0f1016`,
        watermarkText: ``,
        watermarkAlign: `right`,
        watermarkFont: `Rubik`,
        muteAudio: !1
    },
    eo = {
        image: ``,
        position: `start`,
        durationSec: .5
    },
    to = 0,
    no = (e, t) => ({
        id: `n${to++}`,
        kind: e,
        name: t
    }),
    H = Ta((e, t) => ({
        clips: [],
        title: Za,
        list: Qa,
        layout: $a,
        cover: eo,
        notices: [],
        ingesting: !1,
        hydrated: !1,
        hydrate: async () => {
            if (t().hydrated) return;
            let n = await Ya();
            if (!n) {
                e({
                    hydrated: !0
                });
                return
            }
            let {
                snapshot: r,
                blobs: i
            } = n, a = [];
            for (let e of r.clips) {
                let t = i.get(e.id);
                if (!t) continue;
                let n = new File([t], e.name, {
                    type: e.type || t.type
                });
                a.push({
                    id: e.id,
                    file: n,
                    url: URL.createObjectURL(t),
                    thumbnail: e.thumbnail,
                    duration: e.duration,
                    videoWidth: e.videoWidth,
                    videoHeight: e.videoHeight,
                    caption: e.caption,
                    rank: e.rank ? ? 0
                })
            }
            a.some(e => !e.rank) && a.forEach((e, t) => {
                e.rank = t + 1
            }), e({
                clips: a,
                title: { ...Za,
                    ...r.title
                },
                list: { ...Qa,
                    ...r.list
                },
                layout: { ...$a,
                    ...r.layout
                },
                cover: { ...eo,
                    ...r.cover
                },
                hydrated: !0
            })
        },
        resetProject: async () => {
            t().clips.forEach(e => URL.revokeObjectURL(e.url)), e({
                clips: [],
                title: Za,
                list: Qa,
                layout: $a,
                cover: eo,
                notices: []
            }), await Xa()
        },
        addFiles: async n => {
            let r = Array.from(n);
            if (!r.length) return;
            e({
                ingesting: !0
            });
            let i = [],
                a = [];
            for (let e of r) {
                let t = Ma(e);
                if (t) {
                    i.push(no(t, e.name));
                    continue
                }
                try {
                    a.push(await ka(e))
                } catch (t) {
                    let n = t instanceof Oa ? t.kind : `decode`;
                    i.push(no(n, e.name))
                }
            }
            let o = t().clips.length > 0;
            e(e => {
                let t = e.clips.reduce((e, t) => Math.max(e, t.rank), 0),
                    n = a.map(e => ({ ...e,
                        rank: ++t
                    }));
                return {
                    clips: [...e.clips, ...n],
                    notices: [...e.notices, ...i],
                    ingesting: !1
                }
            }), !o && a.length && La(`first_clip_added`), await Promise.all(a.map(e => Ka(e.id, e.file))), ao()
        },
        removeClip: t => {
            e(e => {
                let n = e.clips.find(e => e.id === t);
                n && URL.revokeObjectURL(n.url);
                let r = e.clips.filter(e => e.id !== t),
                    i = [...r].sort((e, t) => e.rank - t.rank),
                    a = new Map(i.map((e, t) => [e.id, t + 1]));
                return {
                    clips: r.map(e => ({ ...e,
                        rank: a.get(e.id)
                    }))
                }
            }), qa(t), ao()
        },
        setRank: (t, n) => {
            e(e => {
                let r = e.clips.find(e => e.id === t);
                if (!r || r.rank === n) return {};
                let i = r.rank;
                return {
                    clips: e.clips.map(e => e.id === t ? { ...e,
                        rank: n
                    } : e.rank === n ? { ...e,
                        rank: i
                    } : e)
                }
            }), ao()
        },
        reorderClips: (t, n) => {
            e(e => {
                let r = e.clips.slice(),
                    [i] = r.splice(t, 1);
                return r.splice(n, 0, i), {
                    clips: r
                }
            }), ao()
        },
        setClipOrder: t => {
            e(e => {
                let n = new Map(e.clips.map(e => [e.id, e]));
                return {
                    clips: t.map(e => n.get(e)).filter(e => !!e)
                }
            }), ao()
        },
        shuffle: () => {
            e(e => {
                let t = e.clips;
                if (t.length < 2) return {};
                let n = t;
                for (let e = 0; e < 12; e++) {
                    let e = t.slice();
                    for (let t = e.length - 1; t > 0; t--) {
                        let n = Math.floor(Math.random() * (t + 1));
                        [e[t], e[n]] = [e[n], e[t]]
                    }
                    if (e.some((e, n) => e.id !== t[n].id)) {
                        n = e;
                        break
                    }
                }
                return {
                    clips: n
                }
            }), ao()
        },
        setCaption: (t, n) => {
            e(e => ({
                clips: e.clips.map(e => e.id === t ? { ...e,
                    caption: n
                } : e)
            })), ao()
        },
        setTitle: t => {
            e(e => ({
                title: { ...e.title,
                    ...t
                }
            })), ao()
        },
        toggleHighlightWord: t => {
            e(e => {
                let n = e.title.highlightWords.includes(t) ? e.title.highlightWords.filter(e => e !== t) : [...e.title.highlightWords, t];
                return {
                    title: { ...e.title,
                        highlightWords: n
                    }
                }
            }), ao()
        },
        setList: t => {
            e(e => ({
                list: { ...e.list,
                    ...t
                }
            })), ao()
        },
        setLayout: t => {
            e(e => ({
                layout: { ...e.layout,
                    ...t
                }
            })), ao()
        },
        setCover: t => {
            e(e => ({
                cover: { ...e.cover,
                    ...t
                }
            })), ao()
        },
        dismissNotice: t => e(e => ({
            notices: e.notices.filter(e => e.id !== t)
        }))
    }));

function ro() {
    let e = H.getState();
    return {
        schema: 1,
        clips: e.clips.map(e => ({
            id: e.id,
            name: e.file.name,
            type: e.file.type,
            caption: e.caption,
            duration: e.duration,
            videoWidth: e.videoWidth,
            videoHeight: e.videoHeight,
            thumbnail: e.thumbnail,
            rank: e.rank
        })),
        title: e.title,
        list: e.list,
        layout: e.layout,
        cover: e.cover
    }
}
var io;

function ao() {
    H.getState().hydrated && (clearTimeout(io), io = setTimeout(() => void Ja(ro()), 300))
}
var oo = e => ({
        clips: e.clips,
        title: e.title,
        list: e.list,
        layout: e.layout,
        cover: e.cover
    }),
    so = `rankter.lang`;

function co() {
    let {
        lang: e,
        dict: t
    } = Vi(), n = $n(), {
        pathname: r
    } = Zn(), i = e => {
        try {
            localStorage.setItem(so, e)
        } catch {}
        let t = r.split(`/`).filter(Boolean),
            i = t[0] && Ii(t[0]) ? t.slice(1).join(`/`) : t.join(`/`);
        if (pa(i) && !fa(e, i)) {
            n(fa(e, `guides`) ? Ri(e, `guides`) : Ri(e));
            return
        }
        n(Ri(e, i))
    };
    return (0, y.jsxs)(`label`, {
        className: `lang`,
        children: [(0, y.jsx)(`span`, {
            className: `visually-hidden`,
            children: t.header.languageLabel
        }), (0, y.jsx)(`select`, {
            className: `lang__select`,
            value: e,
            onChange: e => i(e.target.value),
            "aria-label": t.header.languageLabel,
            children: wi.map(e => (0, y.jsx)(`option`, {
                value: e,
                children: Di[e]
            }, e))
        })]
    })
}

function lo() {
    let {
        dict: e,
        lang: t
    } = Vi(), n = fa(t, `guides`) ? t : `en`;
    return (0, y.jsx)(`nav`, {
        className: `header__nav`,
        "aria-label": e.footer.siteLinksLabel,
        children: (0, y.jsx)(Kr, {
            className: ({
                isActive: e
            }) => `header__nav-link${e?` header__nav-link--on`:``}`,
            to: Ri(n, `guides`),
            children: e.header.guidesLink
        })
    })
}
var uo = e => ({
        width: e,
        height: e,
        viewBox: `0 0 24 24`,
        fill: `currentColor`,
        "aria-hidden": !0
    }),
    fo = ({
        size: e = 20
    }) => (0, y.jsx)(`svg`, { ...uo(e),
        children: (0, y.jsx)(`path`, {
            d: `M8 5v14l11-7z`
        })
    }),
    po = ({
        size: e = 20
    }) => (0, y.jsx)(`svg`, { ...uo(e),
        children: (0, y.jsx)(`path`, {
            d: `M6 5h4v14H6zM14 5h4v14h-4z`
        })
    }),
    mo = ({
        size: e = 18
    }) => (0, y.jsx)(`svg`, { ...uo(e),
        children: (0, y.jsx)(`path`, {
            d: `M7 6h2v12H7zM20 6v12l-9-6z`
        })
    }),
    ho = ({
        size: e = 18
    }) => (0, y.jsx)(`svg`, { ...uo(e),
        children: (0, y.jsx)(`path`, {
            d: `M15 6h2v12h-2zM4 6l9 6-9 6z`
        })
    }),
    go = ({
        size: e = 18
    }) => (0, y.jsx)(`svg`, { ...uo(e),
        children: (0, y.jsx)(`path`, {
            d: `M4 9v6h4l5 5V4L8 9H4zm11.5 3a4 4 0 0 0-2-3.46v6.92A4 4 0 0 0 15.5 12z`
        })
    }),
    _o = ({
        size: e = 18
    }) => (0, y.jsxs)(`svg`, { ...uo(e),
        children: [(0, y.jsx)(`path`, {
            d: `M4 9v6h4l5 5V4L8 9H4z`
        }), (0, y.jsx)(`path`, {
            d: `M16 8l5 8M21 8l-5 8`,
            stroke: `currentColor`,
            strokeWidth: `1.8`,
            fill: `none`,
            strokeLinecap: `round`
        })]
    }),
    vo = ({
        size: e = 16
    }) => (0, y.jsxs)(`svg`, { ...uo(e),
        children: [(0, y.jsx)(`path`, {
            d: `M12 3v10m0 0l-4-4m4 4l4-4`,
            stroke: `currentColor`,
            strokeWidth: `2`,
            fill: `none`,
            strokeLinecap: `round`,
            strokeLinejoin: `round`
        }), (0, y.jsx)(`path`, {
            d: `M5 19h14`,
            stroke: `currentColor`,
            strokeWidth: `2`,
            fill: `none`,
            strokeLinecap: `round`
        })]
    }),
    yo = ({
        size: e = 15
    }) => (0, y.jsx)(`svg`, { ...uo(e),
        children: (0, y.jsx)(`path`, {
            d: `M16 3h5v5M4 20l17-17M21 16v5h-5M15 15l6 6M4 4l5 5`,
            stroke: `currentColor`,
            strokeWidth: `2`,
            fill: `none`,
            strokeLinecap: `round`,
            strokeLinejoin: `round`
        })
    }),
    bo = {
        left: `M4 6h16M4 12h10M4 18h13`,
        center: `M4 6h16M7 12h10M6 18h12`,
        right: `M4 6h16M10 12h10M7 18h13`
    },
    xo = ({
        dir: e,
        size: t = 16
    }) => (0, y.jsx)(`svg`, { ...uo(t),
        children: (0, y.jsx)(`path`, {
            d: bo[e],
            stroke: `currentColor`,
            strokeWidth: `2`,
            fill: `none`,
            strokeLinecap: `round`
        })
    }),
    So = ({
        size: e = 22
    }) => (0, y.jsx)(`svg`, { ...uo(e),
        children: (0, y.jsx)(`path`, {
            d: `M12 5v14M5 12h14`,
            stroke: `currentColor`,
            strokeWidth: `2.2`,
            fill: `none`,
            strokeLinecap: `round`
        })
    }),
    Co = `rankter:export`;

function wo(e) {
    let t = Math.round(e);
    return `${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`
}

function To() {
    let {
        dict: e,
        lang: t,
        t: n
    } = Vi(), r = H(e => e.clips), i = r.reduce((e, t) => e + t.duration, 0);
    return (0, y.jsx)(`header`, {
        className: `header`,
        children: (0, y.jsxs)(`div`, {
            className: `container header__inner`,
            children: [(0, y.jsxs)(Gr, {
                className: `brand`,
                to: Ri(t),
                children: [(0, y.jsxs)(`span`, {
                    className: `brand__logo`,
                    children: [`rank`, (0, y.jsx)(`span`, {
                        children: `ter`
                    })]
                }), (0, y.jsx)(`span`, {
                    className: `brand__tag`,
                    children: e.header.tagline
                })]
            }), (0, y.jsx)(lo, {}), (0, y.jsxs)(`div`, {
                className: `header__status`,
                children: [n(e.header.clipsCount, {
                    n: r.length
                }), ` · `, wo(i), ` `, e.header.totalSuffix, ` ·`, ` `, e.header.renderNote]
            }), (0, y.jsx)(`div`, {
                className: `header__spacer`
            }), (0, y.jsxs)(`button`, {
                className: `btn btn--primary`,
                onClick: () => window.dispatchEvent(new CustomEvent(Co)),
                disabled: !r.length,
                "data-testid": `header-export`,
                children: [(0, y.jsx)(vo, {}), ` `, e.header.exportCta]
            }), (0, y.jsx)(co, {})]
        })
    })
}

function Eo({
    slot: e
}) {
    let {
        dict: t
    } = Vi(), {
        pathname: n
    } = Zn(), r = Ci[e];
    return (0, b.useEffect)(() => {
        if (r) try {
            (window.adsbygoogle = window.adsbygoogle || []).push({})
        } catch {}
    }, [r, n]), r ? (0, y.jsxs)(`div`, {
        className: `ad-slot`,
        "data-ad-placement": e,
        children: [(0, y.jsx)(`span`, {
            className: `ad-slot__label`,
            children: t.ads.label
        }), (0, y.jsx)(`ins`, {
            className: `adsbygoogle`,
            style: {
                display: `block`
            },
            "data-ad-client": Si,
            "data-ad-slot": r,
            "data-ad-format": `auto`,
            "data-full-width-responsive": `true`
        }, n)]
    }) : null
}

function Do({
    lang: e
}) {
    let {
        dict: t
    } = Vi(), n = {
        about: t.footer.about,
        contact: t.footer.contact,
        privacy: t.footer.privacyPolicy,
        changelog: t.footer.changelog
    };
    return (0, y.jsx)(`nav`, {
        className: `footer__links`,
        "aria-label": t.footer.siteLinksLabel,
        children: sa.map(t => (0, y.jsx)(Gr, {
            to: Ri(fa(e, t) ? e : `en`, t),
            children: n[t]
        }, t))
    })
}

function Oo() {
    let {
        dict: e
    } = Vi(), t = H(e => e.addFiles), n = H(e => e.ingesting), r = (0, b.useRef)(null), [i, a] = (0, b.useState)(!1);
    return (0, y.jsxs)(`div`, {
        className: `uploader${i?` uploader--over`:``}`,
        onDragOver: e => {
            e.preventDefault(), a(!0)
        },
        onDragLeave: () => a(!1),
        onDrop: e => {
            e.preventDefault(), a(!1), e.dataTransfer.files ? .length && t(e.dataTransfer.files)
        },
        children: [(0, y.jsx)(`div`, {
            className: `uploader__icon`,
            children: (0, y.jsx)(So, {})
        }), (0, y.jsx)(`div`, {
            className: `uploader__title`,
            children: e.upload.dropHere
        }), (0, y.jsx)(`div`, {
            style: {
                margin: `12px 0 12px`
            },
            children: (0, y.jsx)(`button`, {
                className: `btn btn--primary`,
                onClick: () => r.current ? .click(),
                disabled: n,
                children: e.upload.browse
            })
        }), (0, y.jsxs)(`div`, {
            className: `uploader__hint`,
            children: [e.upload.hint, ` · `, e.upload.limitsNote]
        }), (0, y.jsx)(`input`, {
            ref: r,
            type: `file`,
            accept: `video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v`,
            multiple: !0,
            hidden: !0,
            onChange: e => {
                e.target.files ? .length && t(e.target.files), e.target.value = ``
            }
        })]
    })
}
var ko = {
    badType: `errorBadType`,
    tooLarge: `errorTooLarge`,
    tooLong: `errorTooLong`,
    decode: `errorDecode`
};

function Ao() {
    let {
        dict: e,
        t
    } = Vi(), n = H(e => e.notices), r = H(e => e.dismissNotice);
    return n.length ? (0, y.jsx)(`div`, {
        className: `notices`,
        role: `alert`,
        children: n.map(n => (0, y.jsxs)(`div`, {
            className: `notice`,
            children: [(0, y.jsx)(`span`, {
                children: t(e.upload[ko[n.kind]], {
                    name: n.name
                })
            }), (0, y.jsx)(`button`, {
                onClick: () => r(n.id),
                "aria-label": `Dismiss`,
                children: `×`
            })]
        }, n.id))
    }) : null
}

function jo() {
    var e = [...arguments];
    return (0, b.useMemo)(() => t => {
        e.forEach(e => e(t))
    }, e)
}
var Mo = typeof window < `u` && window.document !== void 0 && window.document.createElement !== void 0;

function No(e) {
    let t = Object.prototype.toString.call(e);
    return t === `[object Window]` || t === `[object global]`
}

function Po(e) {
    return `nodeType` in e
}

function Fo(e) {
    return e ? No(e) ? e : Po(e) ? e.ownerDocument ? .defaultView ? ? window : window : window
}

function Io(e) {
    let {
        Document: t
    } = Fo(e);
    return e instanceof t
}

function Lo(e) {
    return !No(e) && e instanceof Fo(e).HTMLElement
}

function Ro(e) {
    return e instanceof Fo(e).SVGElement
}

function zo(e) {
    return e ? No(e) ? e.document : Po(e) ? Io(e) ? e : Lo(e) || Ro(e) ? e.ownerDocument : document : document : document
}
var Bo = Mo ? b.useLayoutEffect : b.useEffect;

function Vo(e) {
    let t = (0, b.useRef)(e);
    return Bo(() => {
        t.current = e
    }), (0, b.useCallback)(function() {
        var e = [...arguments];
        return t.current == null ? void 0 : t.current(...e)
    }, [])
}

function Ho() {
    let e = (0, b.useRef)(null);
    return [(0, b.useCallback)((t, n) => {
        e.current = setInterval(t, n)
    }, []), (0, b.useCallback)(() => {
        e.current !== null && (clearInterval(e.current), e.current = null)
    }, [])]
}

function Uo(e, t) {
    t === void 0 && (t = [e]);
    let n = (0, b.useRef)(e);
    return Bo(() => {
        n.current !== e && (n.current = e)
    }, t), n
}

function Wo(e, t) {
    let n = (0, b.useRef)();
    return (0, b.useMemo)(() => {
        let t = e(n.current);
        return n.current = t, t
    }, [...t])
}

function Go(e) {
    let t = Vo(e),
        n = (0, b.useRef)(null);
    return [n, (0, b.useCallback)(e => {
        e !== n.current && t ? .(e, n.current), n.current = e
    }, [])]
}

function Ko(e) {
    let t = (0, b.useRef)();
    return (0, b.useEffect)(() => {
        t.current = e
    }, [e]), t.current
}
var qo = {};

function Jo(e, t) {
    return (0, b.useMemo)(() => {
        if (t) return t;
        let n = qo[e] == null ? 0 : qo[e] + 1;
        return qo[e] = n, e + `-` + n
    }, [e, t])
}

function Yo(e) {
    return function(t) {
        return [...arguments].slice(1).reduce((t, n) => {
            let r = Object.entries(n);
            for (let [n, i] of r) {
                let r = t[n];
                r != null && (t[n] = r + e * i)
            }
            return t
        }, { ...t
        })
    }
}
var Xo = Yo(1),
    Zo = Yo(-1);

function Qo(e) {
    return `clientX` in e && `clientY` in e
}

function $o(e) {
    if (!e) return !1;
    let {
        KeyboardEvent: t
    } = Fo(e.target);
    return t && e instanceof t
}

function es(e) {
    if (!e) return !1;
    let {
        TouchEvent: t
    } = Fo(e.target);
    return t && e instanceof t
}

function ts(e) {
    if (es(e)) {
        if (e.touches && e.touches.length) {
            let {
                clientX: t,
                clientY: n
            } = e.touches[0];
            return {
                x: t,
                y: n
            }
        } else if (e.changedTouches && e.changedTouches.length) {
            let {
                clientX: t,
                clientY: n
            } = e.changedTouches[0];
            return {
                x: t,
                y: n
            }
        }
    }
    return Qo(e) ? {
        x: e.clientX,
        y: e.clientY
    } : null
}
var ns = Object.freeze({
        Translate: {
            toString(e) {
                if (!e) return;
                let {
                    x: t,
                    y: n
                } = e;
                return `translate3d(` + (t ? Math.round(t) : 0) + `px, ` + (n ? Math.round(n) : 0) + `px, 0)`
            }
        },
        Scale: {
            toString(e) {
                if (!e) return;
                let {
                    scaleX: t,
                    scaleY: n
                } = e;
                return `scaleX(` + t + `) scaleY(` + n + `)`
            }
        },
        Transform: {
            toString(e) {
                if (e) return [ns.Translate.toString(e), ns.Scale.toString(e)].join(` `)
            }
        },
        Transition: {
            toString(e) {
                let {
                    property: t,
                    duration: n,
                    easing: r
                } = e;
                return t + ` ` + n + `ms ` + r
            }
        }
    }),
    rs = `a,frame,iframe,input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled),*[tabindex]`;

function is(e) {
    return e.matches(rs) ? e : e.querySelector(rs)
}
var as = {
    display: `none`
};

function os(e) {
    let {
        id: t,
        value: n
    } = e;
    return b.createElement(`div`, {
        id: t,
        style: as
    }, n)
}

function ss(e) {
    let {
        id: t,
        announcement: n,
        ariaLiveType: r = `assertive`
    } = e;
    return b.createElement(`div`, {
        id: t,
        style: {
            position: `fixed`,
            top: 0,
            left: 0,
            width: 1,
            height: 1,
            margin: -1,
            border: 0,
            padding: 0,
            overflow: `hidden`,
            clip: `rect(0 0 0 0)`,
            clipPath: `inset(100%)`,
            whiteSpace: `nowrap`
        },
        role: `status`,
        "aria-live": r,
        "aria-atomic": !0
    }, n)
}

function cs() {
    let [e, t] = (0, b.useState)(``);
    return {
        announce: (0, b.useCallback)(e => {
            e != null && t(e)
        }, []),
        announcement: e
    }
}
var ls = (0, b.createContext)(null);

function us(e) {
    let t = (0, b.useContext)(ls);
    (0, b.useEffect)(() => {
        if (!t) throw Error(`useDndMonitor must be used within a children of <DndContext>`);
        return t(e)
    }, [e, t])
}

function ds() {
    let [e] = (0, b.useState)(() => new Set), t = (0, b.useCallback)(t => (e.add(t), () => e.delete(t)), [e]);
    return [(0, b.useCallback)(t => {
        let {
            type: n,
            event: r
        } = t;
        e.forEach(e => e[n] ? .call(e, r))
    }, [e]), t]
}
var fs = {
        draggable: `
    To pick up a draggable item, press the space bar.
    While dragging, use the arrow keys to move the item.
    Press space again to drop the item in its new position, or press escape to cancel.
  `
    },
    ps = {
        onDragStart(e) {
            let {
                active: t
            } = e;
            return `Picked up draggable item ` + t.id + `.`
        },
        onDragOver(e) {
            let {
                active: t,
                over: n
            } = e;
            return n ? `Draggable item ` + t.id + ` was moved over droppable area ` + n.id + `.` : `Draggable item ` + t.id + ` is no longer over a droppable area.`
        },
        onDragEnd(e) {
            let {
                active: t,
                over: n
            } = e;
            return n ? `Draggable item ` + t.id + ` was dropped over droppable area ` + n.id : `Draggable item ` + t.id + ` was dropped.`
        },
        onDragCancel(e) {
            let {
                active: t
            } = e;
            return `Dragging was cancelled. Draggable item ` + t.id + ` was dropped.`
        }
    };

function ms(e) {
    let {
        announcements: t = ps,
        container: n,
        hiddenTextDescribedById: r,
        screenReaderInstructions: i = fs
    } = e, {
        announce: a,
        announcement: o
    } = cs(), s = Jo(`DndLiveRegion`), [c, l] = (0, b.useState)(!1);
    if ((0, b.useEffect)(() => {
            l(!0)
        }, []), us((0, b.useMemo)(() => ({
            onDragStart(e) {
                let {
                    active: n
                } = e;
                a(t.onDragStart({
                    active: n
                }))
            },
            onDragMove(e) {
                let {
                    active: n,
                    over: r
                } = e;
                t.onDragMove && a(t.onDragMove({
                    active: n,
                    over: r
                }))
            },
            onDragOver(e) {
                let {
                    active: n,
                    over: r
                } = e;
                a(t.onDragOver({
                    active: n,
                    over: r
                }))
            },
            onDragEnd(e) {
                let {
                    active: n,
                    over: r
                } = e;
                a(t.onDragEnd({
                    active: n,
                    over: r
                }))
            },
            onDragCancel(e) {
                let {
                    active: n,
                    over: r
                } = e;
                a(t.onDragCancel({
                    active: n,
                    over: r
                }))
            }
        }), [a, t])), !c) return null;
    let u = b.createElement(b.Fragment, null, b.createElement(os, {
        id: r,
        value: i.draggable
    }), b.createElement(ss, {
        id: s,
        announcement: o
    }));
    return n ? (0, Pe.createPortal)(u, n) : u
}
var hs;
(function(e) {
    e.DragStart = `dragStart`, e.DragMove = `dragMove`, e.DragEnd = `dragEnd`, e.DragCancel = `dragCancel`, e.DragOver = `dragOver`, e.RegisterDroppable = `registerDroppable`, e.SetDroppableDisabled = `setDroppableDisabled`, e.UnregisterDroppable = `unregisterDroppable`
})(hs || = {});

function gs() {}

function _s(e, t) {
    return (0, b.useMemo)(() => ({
        sensor: e,
        options: t ? ? {}
    }), [e, t])
}

function vs() {
    var e = [...arguments];
    return (0, b.useMemo)(() => [...e].filter(e => e != null), [...e])
}
var ys = Object.freeze({
    x: 0,
    y: 0
});

function bs(e, t) {
    return Math.sqrt((e.x - t.x) ** 2 + (e.y - t.y) ** 2)
}

function xs(e, t) {
    let {
        data: {
            value: n
        }
    } = e, {
        data: {
            value: r
        }
    } = t;
    return n - r
}

function Ss(e, t) {
    let {
        data: {
            value: n
        }
    } = e, {
        data: {
            value: r
        }
    } = t;
    return r - n
}

function Cs(e) {
    let {
        left: t,
        top: n,
        height: r,
        width: i
    } = e;
    return [{
        x: t,
        y: n
    }, {
        x: t + i,
        y: n
    }, {
        x: t,
        y: n + r
    }, {
        x: t + i,
        y: n + r
    }]
}

function ws(e, t) {
    if (!e || e.length === 0) return null;
    let [n] = e;
    return t ? n[t] : n
}

function Ts(e, t, n) {
    return t === void 0 && (t = e.left), n === void 0 && (n = e.top), {
        x: t + e.width * .5,
        y: n + e.height * .5
    }
}
var Es = e => {
        let {
            collisionRect: t,
            droppableRects: n,
            droppableContainers: r
        } = e, i = Ts(t, t.left, t.top), a = [];
        for (let e of r) {
            let {
                id: t
            } = e, r = n.get(t);
            if (r) {
                let n = bs(Ts(r), i);
                a.push({
                    id: t,
                    data: {
                        droppableContainer: e,
                        value: n
                    }
                })
            }
        }
        return a.sort(xs)
    },
    Ds = e => {
        let {
            collisionRect: t,
            droppableRects: n,
            droppableContainers: r
        } = e, i = Cs(t), a = [];
        for (let e of r) {
            let {
                id: t
            } = e, r = n.get(t);
            if (r) {
                let n = Cs(r),
                    o = i.reduce((e, t, r) => e + bs(n[r], t), 0),
                    s = Number((o / 4).toFixed(4));
                a.push({
                    id: t,
                    data: {
                        droppableContainer: e,
                        value: s
                    }
                })
            }
        }
        return a.sort(xs)
    };

function Os(e, t) {
    let n = Math.max(t.top, e.top),
        r = Math.max(t.left, e.left),
        i = Math.min(t.left + t.width, e.left + e.width),
        a = Math.min(t.top + t.height, e.top + e.height),
        o = i - r,
        s = a - n;
    if (r < i && n < a) {
        let n = t.width * t.height,
            r = e.width * e.height,
            i = o * s,
            a = i / (n + r - i);
        return Number(a.toFixed(4))
    }
    return 0
}
var ks = e => {
    let {
        collisionRect: t,
        droppableRects: n,
        droppableContainers: r
    } = e, i = [];
    for (let e of r) {
        let {
            id: r
        } = e, a = n.get(r);
        if (a) {
            let n = Os(a, t);
            n > 0 && i.push({
                id: r,
                data: {
                    droppableContainer: e,
                    value: n
                }
            })
        }
    }
    return i.sort(Ss)
};

function As(e, t, n) {
    return { ...e,
        scaleX: t && n ? t.width / n.width : 1,
        scaleY: t && n ? t.height / n.height : 1
    }
}

function js(e, t) {
    return e && t ? {
        x: e.left - t.left,
        y: e.top - t.top
    } : ys
}

function Ms(e) {
    return function(t) {
        return [...arguments].slice(1).reduce((t, n) => ({ ...t,
            top: t.top + e * n.y,
            bottom: t.bottom + e * n.y,
            left: t.left + e * n.x,
            right: t.right + e * n.x
        }), { ...t
        })
    }
}
var Ns = Ms(1);

function Ps(e) {
    if (e.startsWith(`matrix3d(`)) {
        let t = e.slice(9, -1).split(/, /);
        return {
            x: +t[12],
            y: +t[13],
            scaleX: +t[0],
            scaleY: +t[5]
        }
    } else if (e.startsWith(`matrix(`)) {
        let t = e.slice(7, -1).split(/, /);
        return {
            x: +t[4],
            y: +t[5],
            scaleX: +t[0],
            scaleY: +t[3]
        }
    }
    return null
}

function Fs(e, t, n) {
    let r = Ps(t);
    if (!r) return e;
    let {
        scaleX: i,
        scaleY: a,
        x: o,
        y: s
    } = r, c = e.left - o - (1 - i) * parseFloat(n), l = e.top - s - (1 - a) * parseFloat(n.slice(n.indexOf(` `) + 1)), u = i ? e.width / i : e.width, d = a ? e.height / a : e.height;
    return {
        width: u,
        height: d,
        top: l,
        right: c + u,
        bottom: l + d,
        left: c
    }
}
var Is = {
    ignoreTransform: !1
};

function Ls(e, t) {
    t === void 0 && (t = Is);
    let n = e.getBoundingClientRect();
    if (t.ignoreTransform) {
        let {
            transform: t,
            transformOrigin: r
        } = Fo(e).getComputedStyle(e);
        t && (n = Fs(n, t, r))
    }
    let {
        top: r,
        left: i,
        width: a,
        height: o,
        bottom: s,
        right: c
    } = n;
    return {
        top: r,
        left: i,
        width: a,
        height: o,
        bottom: s,
        right: c
    }
}

function Rs(e) {
    return Ls(e, {
        ignoreTransform: !0
    })
}

function zs(e) {
    let t = e.innerWidth,
        n = e.innerHeight;
    return {
        top: 0,
        left: 0,
        right: t,
        bottom: n,
        width: t,
        height: n
    }
}

function Bs(e, t) {
    return t === void 0 && (t = Fo(e).getComputedStyle(e)), t.position === `fixed`
}

function Vs(e, t) {
    t === void 0 && (t = Fo(e).getComputedStyle(e));
    let n = /(auto|scroll|overlay)/;
    return [`overflow`, `overflowX`, `overflowY`].some(e => {
        let r = t[e];
        return typeof r == `string` && n.test(r)
    })
}

function Hs(e, t) {
    let n = [];

    function r(i) {
        if (t != null && n.length >= t || !i) return n;
        if (Io(i) && i.scrollingElement != null && !n.includes(i.scrollingElement)) return n.push(i.scrollingElement), n;
        if (!Lo(i) || Ro(i) || n.includes(i)) return n;
        let a = Fo(e).getComputedStyle(i);
        return i !== e && Vs(i, a) && n.push(i), Bs(i, a) ? n : r(i.parentNode)
    }
    return e ? r(e) : n
}

function Us(e) {
    let [t] = Hs(e, 1);
    return t ? ? null
}

function Ws(e) {
    return !Mo || !e ? null : No(e) ? e : Po(e) ? Io(e) || e === zo(e).scrollingElement ? window : Lo(e) ? e : null : null
}

function Gs(e) {
    return No(e) ? e.scrollX : e.scrollLeft
}

function Ks(e) {
    return No(e) ? e.scrollY : e.scrollTop
}

function qs(e) {
    return {
        x: Gs(e),
        y: Ks(e)
    }
}
var Js;
(function(e) {
    e[e.Forward = 1] = `Forward`, e[e.Backward = -1] = `Backward`
})(Js || = {});

function Ys(e) {
    return !Mo || !e ? !1 : e === document.scrollingElement
}

function Xs(e) {
    let t = {
            x: 0,
            y: 0
        },
        n = Ys(e) ? {
            height: window.innerHeight,
            width: window.innerWidth
        } : {
            height: e.clientHeight,
            width: e.clientWidth
        },
        r = {
            x: e.scrollWidth - n.width,
            y: e.scrollHeight - n.height
        };
    return {
        isTop: e.scrollTop <= t.y,
        isLeft: e.scrollLeft <= t.x,
        isBottom: e.scrollTop >= r.y,
        isRight: e.scrollLeft >= r.x,
        maxScroll: r,
        minScroll: t
    }
}
var Zs = {
    x: .2,
    y: .2
};

function Qs(e, t, n, r, i) {
    let {
        top: a,
        left: o,
        right: s,
        bottom: c
    } = n;
    r === void 0 && (r = 10), i === void 0 && (i = Zs);
    let {
        isTop: l,
        isBottom: u,
        isLeft: d,
        isRight: f
    } = Xs(e), p = {
        x: 0,
        y: 0
    }, m = {
        x: 0,
        y: 0
    }, h = {
        height: t.height * i.y,
        width: t.width * i.x
    };
    return !l && a <= t.top + h.height ? (p.y = Js.Backward, m.y = r * Math.abs((t.top + h.height - a) / h.height)) : !u && c >= t.bottom - h.height && (p.y = Js.Forward, m.y = r * Math.abs((t.bottom - h.height - c) / h.height)), !f && s >= t.right - h.width ? (p.x = Js.Forward, m.x = r * Math.abs((t.right - h.width - s) / h.width)) : !d && o <= t.left + h.width && (p.x = Js.Backward, m.x = r * Math.abs((t.left + h.width - o) / h.width)), {
        direction: p,
        speed: m
    }
}

function $s(e) {
    if (e === document.scrollingElement) {
        let {
            innerWidth: e,
            innerHeight: t
        } = window;
        return {
            top: 0,
            left: 0,
            right: e,
            bottom: t,
            width: e,
            height: t
        }
    }
    let {
        top: t,
        left: n,
        right: r,
        bottom: i
    } = e.getBoundingClientRect();
    return {
        top: t,
        left: n,
        right: r,
        bottom: i,
        width: e.clientWidth,
        height: e.clientHeight
    }
}

function ec(e) {
    return e.reduce((e, t) => Xo(e, qs(t)), ys)
}

function tc(e) {
    return e.reduce((e, t) => e + Gs(t), 0)
}

function nc(e) {
    return e.reduce((e, t) => e + Ks(t), 0)
}

function rc(e, t) {
    if (t === void 0 && (t = Ls), !e) return;
    let {
        top: n,
        left: r,
        bottom: i,
        right: a
    } = t(e);
    Us(e) && (i <= 0 || a <= 0 || n >= window.innerHeight || r >= window.innerWidth) && e.scrollIntoView({
        block: `center`,
        inline: `center`
    })
}
var ic = [
        [`x`, [`left`, `right`], tc],
        [`y`, [`top`, `bottom`], nc]
    ],
    ac = class {
        constructor(e, t) {
            this.rect = void 0, this.width = void 0, this.height = void 0, this.top = void 0, this.bottom = void 0, this.right = void 0, this.left = void 0;
            let n = Hs(t),
                r = ec(n);
            this.rect = { ...e
            }, this.width = e.width, this.height = e.height;
            for (let [e, t, i] of ic)
                for (let a of t) Object.defineProperty(this, a, {
                    get: () => {
                        let t = i(n),
                            o = r[e] - t;
                        return this.rect[a] + o
                    },
                    enumerable: !0
                });
            Object.defineProperty(this, "rect", {
                enumerable: !1
            })
        }
    },
    oc = class {
        constructor(e) {
            this.target = void 0, this.listeners = [], this.removeAll = () => {
                this.listeners.forEach(e => this.target ? .removeEventListener(...e))
            }, this.target = e
        }
        add(e, t, n) {
            var r;
            (r = this.target) == null || r.addEventListener(e, t, n), this.listeners.push([e, t, n])
        }
    };

function sc(e) {
    let {
        EventTarget: t
    } = Fo(e);
    return e instanceof t ? e : zo(e)
}

function cc(e, t) {
    let n = Math.abs(e.x),
        r = Math.abs(e.y);
    return typeof t == `number` ? Math.sqrt(n ** 2 + r ** 2) > t : `x` in t && `y` in t ? n > t.x && r > t.y : `x` in t ? n > t.x : `y` in t && r > t.y
}
var lc;
(function(e) {
    e.Click = `click`, e.DragStart = `dragstart`, e.Keydown = `keydown`, e.ContextMenu = `contextmenu`, e.Resize = `resize`, e.SelectionChange = `selectionchange`, e.VisibilityChange = `visibilitychange`
})(lc || = {});

function uc(e) {
    e.preventDefault()
}

function dc(e) {
    e.stopPropagation()
}
var U;
(function(e) {
    e.Space = `Space`, e.Down = `ArrowDown`, e.Right = `ArrowRight`, e.Left = `ArrowLeft`, e.Up = `ArrowUp`, e.Esc = `Escape`, e.Enter = `Enter`, e.Tab = `Tab`
})(U || = {});
var fc = {
        start: [U.Space, U.Enter],
        cancel: [U.Esc],
        end: [U.Space, U.Enter, U.Tab]
    },
    pc = (e, t) => {
        let {
            currentCoordinates: n
        } = t;
        switch (e.code) {
            case U.Right:
                return { ...n,
                    x: n.x + 25
                };
            case U.Left:
                return { ...n,
                    x: n.x - 25
                };
            case U.Down:
                return { ...n,
                    y: n.y + 25
                };
            case U.Up:
                return { ...n,
                    y: n.y - 25
                }
        }
    },
    mc = class {
        constructor(e) {
            this.props = void 0, this.autoScrollEnabled = !1, this.referenceCoordinates = void 0, this.listeners = void 0, this.windowListeners = void 0, this.props = e;
            let {
                event: {
                    target: t
                }
            } = e;
            this.props = e, this.listeners = new oc(zo(t)), this.windowListeners = new oc(Fo(t)), this.handleKeyDown = this.handleKeyDown.bind(this), this.handleCancel = this.handleCancel.bind(this), this.attach()
        }
        attach() {
            this.handleStart(), this.windowListeners.add(lc.Resize, this.handleCancel), this.windowListeners.add(lc.VisibilityChange, this.handleCancel), setTimeout(() => this.listeners.add(lc.Keydown, this.handleKeyDown))
        }
        handleStart() {
            let {
                activeNode: e,
                onStart: t
            } = this.props, n = e.node.current;
            n && rc(n), t(ys)
        }
        handleKeyDown(e) {
            if ($o(e)) {
                let {
                    active: t,
                    context: n,
                    options: r
                } = this.props, {
                    keyboardCodes: i = fc,
                    coordinateGetter: a = pc,
                    scrollBehavior: o = `smooth`
                } = r, {
                    code: s
                } = e;
                if (i.end.includes(s)) {
                    this.handleEnd(e);
                    return
                }
                if (i.cancel.includes(s)) {
                    this.handleCancel(e);
                    return
                }
                let {
                    collisionRect: c
                } = n.current, l = c ? {
                    x: c.left,
                    y: c.top
                } : ys;
                this.referenceCoordinates || = l;
                let u = a(e, {
                    active: t,
                    context: n.current,
                    currentCoordinates: l
                });
                if (u) {
                    let t = Zo(u, l),
                        r = {
                            x: 0,
                            y: 0
                        },
                        {
                            scrollableAncestors: i
                        } = n.current;
                    for (let n of i) {
                        let i = e.code,
                            {
                                isTop: a,
                                isRight: s,
                                isLeft: c,
                                isBottom: l,
                                maxScroll: d,
                                minScroll: f
                            } = Xs(n),
                            p = $s(n),
                            m = {
                                x: Math.min(i === U.Right ? p.right - p.width / 2 : p.right, Math.max(i === U.Right ? p.left : p.left + p.width / 2, u.x)),
                                y: Math.min(i === U.Down ? p.bottom - p.height / 2 : p.bottom, Math.max(i === U.Down ? p.top : p.top + p.height / 2, u.y))
                            },
                            h = i === U.Right && !s || i === U.Left && !c,
                            g = i === U.Down && !l || i === U.Up && !a;
                        if (h && m.x !== u.x) {
                            let e = n.scrollLeft + t.x,
                                a = i === U.Right && e <= d.x || i === U.Left && e >= f.x;
                            if (a && !t.y) {
                                n.scrollTo({
                                    left: e,
                                    behavior: o
                                });
                                return
                            }
                            a ? r.x = n.scrollLeft - e : r.x = i === U.Right ? n.scrollLeft - d.x : n.scrollLeft - f.x, r.x && n.scrollBy({
                                left: -r.x,
                                behavior: o
                            });
                            break
                        } else if (g && m.y !== u.y) {
                            let e = n.scrollTop + t.y,
                                a = i === U.Down && e <= d.y || i === U.Up && e >= f.y;
                            if (a && !t.x) {
                                n.scrollTo({
                                    top: e,
                                    behavior: o
                                });
                                return
                            }
                            a ? r.y = n.scrollTop - e : r.y = i === U.Down ? n.scrollTop - d.y : n.scrollTop - f.y, r.y && n.scrollBy({
                                top: -r.y,
                                behavior: o
                            });
                            break
                        }
                    }
                    this.handleMove(e, Xo(Zo(u, this.referenceCoordinates), r))
                }
            }
        }
        handleMove(e, t) {
            let {
                onMove: n
            } = this.props;
            e.preventDefault(), n(t)
        }
        handleEnd(e) {
            let {
                onEnd: t
            } = this.props;
            e.preventDefault(), this.detach(), t()
        }
        handleCancel(e) {
            let {
                onCancel: t
            } = this.props;
            e.preventDefault(), this.detach(), t()
        }
        detach() {
            this.listeners.removeAll(), this.windowListeners.removeAll()
        }
    };
mc.activators = [{
    eventName: `onKeyDown`,
    handler: (e, t, n) => {
        let {
            keyboardCodes: r = fc,
            onActivation: i
        } = t, {
            active: a
        } = n, {
            code: o
        } = e.nativeEvent;
        if (r.start.includes(o)) {
            let t = a.activatorNode.current;
            return t && e.target !== t ? !1 : (e.preventDefault(), i ? .({
                event: e.nativeEvent
            }), !0)
        }
        return !1
    }
}];

function hc(e) {
    return !!(e && `distance` in e)
}

function gc(e) {
    return !!(e && `delay` in e)
}
var _c = class {
        constructor(e, t, n) {
            n === void 0 && (n = sc(e.event.target)), this.props = void 0, this.events = void 0, this.autoScrollEnabled = !0, this.document = void 0, this.activated = !1, this.initialCoordinates = void 0, this.timeoutId = null, this.listeners = void 0, this.documentListeners = void 0, this.windowListeners = void 0, this.props = e, this.events = t;
            let {
                event: r
            } = e, {
                target: i
            } = r;
            this.props = e, this.events = t, this.document = zo(i), this.documentListeners = new oc(this.document), this.listeners = new oc(n), this.windowListeners = new oc(Fo(i)), this.initialCoordinates = ts(r) ? ? ys, this.handleStart = this.handleStart.bind(this), this.handleMove = this.handleMove.bind(this), this.handleEnd = this.handleEnd.bind(this), this.handleCancel = this.handleCancel.bind(this), this.handleKeydown = this.handleKeydown.bind(this), this.removeTextSelection = this.removeTextSelection.bind(this), this.attach()
        }
        attach() {
            let {
                events: e,
                props: {
                    options: {
                        activationConstraint: t,
                        bypassActivationConstraint: n
                    }
                }
            } = this;
            if (this.listeners.add(e.move.name, this.handleMove, {
                    passive: !1
                }), this.listeners.add(e.end.name, this.handleEnd), e.cancel && this.listeners.add(e.cancel.name, this.handleCancel), this.windowListeners.add(lc.Resize, this.handleCancel), this.windowListeners.add(lc.DragStart, uc), this.windowListeners.add(lc.VisibilityChange, this.handleCancel), this.windowListeners.add(lc.ContextMenu, uc), this.documentListeners.add(lc.Keydown, this.handleKeydown), t) {
                if (n != null && n({
                        event: this.props.event,
                        activeNode: this.props.activeNode,
                        options: this.props.options
                    })) return this.handleStart();
                if (gc(t)) {
                    this.timeoutId = setTimeout(this.handleStart, t.delay), this.handlePending(t);
                    return
                }
                if (hc(t)) {
                    this.handlePending(t);
                    return
                }
            }
            this.handleStart()
        }
        detach() {
            this.listeners.removeAll(), this.windowListeners.removeAll(), setTimeout(this.documentListeners.removeAll, 50), this.timeoutId !== null && (clearTimeout(this.timeoutId), this.timeoutId = null)
        }
        handlePending(e, t) {
            let {
                active: n,
                onPending: r
            } = this.props;
            r(n, e, this.initialCoordinates, t)
        }
        handleStart() {
            let {
                initialCoordinates: e
            } = this, {
                onStart: t
            } = this.props;
            e && (this.activated = !0, this.documentListeners.add(lc.Click, dc, {
                capture: !0
            }), this.removeTextSelection(), this.documentListeners.add(lc.SelectionChange, this.removeTextSelection), t(e))
        }
        handleMove(e) {
            let {
                activated: t,
                initialCoordinates: n,
                props: r
            } = this, {
                onMove: i,
                options: {
                    activationConstraint: a
                }
            } = r;
            if (!n) return;
            let o = ts(e) ? ? ys,
                s = Zo(n, o);
            if (!t && a) {
                if (hc(a)) {
                    if (a.tolerance != null && cc(s, a.tolerance)) return this.handleCancel();
                    if (cc(s, a.distance)) return this.handleStart()
                }
                if (gc(a) && cc(s, a.tolerance)) return this.handleCancel();
                this.handlePending(a, s);
                return
            }
            e.cancelable && e.preventDefault(), i(o)
        }
        handleEnd() {
            let {
                onAbort: e,
                onEnd: t
            } = this.props;
            this.detach(), this.activated || e(this.props.active), t()
        }
        handleCancel() {
            let {
                onAbort: e,
                onCancel: t
            } = this.props;
            this.detach(), this.activated || e(this.props.active), t()
        }
        handleKeydown(e) {
            e.code === U.Esc && this.handleCancel()
        }
        removeTextSelection() {
            var e;
            (e = this.document.getSelection()) == null || e.removeAllRanges()
        }
    },
    vc = {
        cancel: {
            name: `pointercancel`
        },
        move: {
            name: `pointermove`
        },
        end: {
            name: `pointerup`
        }
    },
    yc = class extends _c {
        constructor(e) {
            let {
                event: t
            } = e, n = zo(t.target);
            super(e, vc, n)
        }
    };
yc.activators = [{
    eventName: `onPointerDown`,
    handler: (e, t) => {
        let {
            nativeEvent: n
        } = e, {
            onActivation: r
        } = t;
        return !n.isPrimary || n.button !== 0 ? !1 : (r ? .({
            event: n
        }), !0)
    }
}];
var W = {
        move: {
            name: `mousemove`
        },
        end: {
            name: `mouseup`
        }
    },
    bc;
(function(e) {
    e[e.RightClick = 2] = `RightClick`
})(bc || = {});
var xc = class extends _c {
    constructor(e) {
        super(e, W, zo(e.event.target))
    }
};
xc.activators = [{
    eventName: `onMouseDown`,
    handler: (e, t) => {
        let {
            nativeEvent: n
        } = e, {
            onActivation: r
        } = t;
        return n.button === bc.RightClick ? !1 : (r ? .({
            event: n
        }), !0)
    }
}];
var Sc = {
        cancel: {
            name: `touchcancel`
        },
        move: {
            name: `touchmove`
        },
        end: {
            name: `touchend`
        }
    },
    Cc = class extends _c {
        constructor(e) {
            super(e, Sc)
        }
        static setup() {
            return window.addEventListener(Sc.move.name, e, {
                    capture: !1,
                    passive: !1
                }),
                function() {
                    window.removeEventListener(Sc.move.name, e)
                };

            function e() {}
        }
    };
Cc.activators = [{
    eventName: `onTouchStart`,
    handler: (e, t) => {
        let {
            nativeEvent: n
        } = e, {
            onActivation: r
        } = t, {
            touches: i
        } = n;
        return i.length > 1 ? !1 : (r ? .({
            event: n
        }), !0)
    }
}];
var wc;
(function(e) {
    e[e.Pointer = 0] = `Pointer`, e[e.DraggableRect = 1] = `DraggableRect`
})(wc || = {});
var Tc;
(function(e) {
    e[e.TreeOrder = 0] = `TreeOrder`, e[e.ReversedTreeOrder = 1] = `ReversedTreeOrder`
})(Tc || = {});

function Ec(e) {
    let {
        acceleration: t,
        activator: n = wc.Pointer,
        canScroll: r,
        draggingRect: i,
        enabled: a,
        interval: o = 5,
        order: s = Tc.TreeOrder,
        pointerCoordinates: c,
        scrollableAncestors: l,
        scrollableAncestorRects: u,
        delta: d,
        threshold: f
    } = e, p = Oc({
        delta: d,
        disabled: !a
    }), [m, h] = Ho(), g = (0, b.useRef)({
        x: 0,
        y: 0
    }), _ = (0, b.useRef)({
        x: 0,
        y: 0
    }), v = (0, b.useMemo)(() => {
        switch (n) {
            case wc.Pointer:
                return c ? {
                    top: c.y,
                    bottom: c.y,
                    left: c.x,
                    right: c.x
                } : null;
            case wc.DraggableRect:
                return i
        }
    }, [n, i, c]), y = (0, b.useRef)(null), x = (0, b.useCallback)(() => {
        let e = y.current;
        if (!e) return;
        let t = g.current.x * _.current.x,
            n = g.current.y * _.current.y;
        e.scrollBy(t, n)
    }, []), S = (0, b.useMemo)(() => s === Tc.TreeOrder ? [...l].reverse() : l, [s, l]);
    (0, b.useEffect)(() => {
        if (!a || !l.length || !v) {
            h();
            return
        }
        for (let e of S) {
            if (r ? .(e) === !1) continue;
            let n = l.indexOf(e),
                i = u[n];
            if (!i) continue;
            let {
                direction: a,
                speed: s
            } = Qs(e, i, v, t, f);
            for (let e of [`x`, `y`]) p[e][a[e]] || (s[e] = 0, a[e] = 0);
            if (s.x > 0 || s.y > 0) {
                h(), y.current = e, m(x, o), g.current = s, _.current = a;
                return
            }
        }
        g.current = {
            x: 0,
            y: 0
        }, _.current = {
            x: 0,
            y: 0
        }, h()
    }, [t, x, r, h, a, o, JSON.stringify(v), JSON.stringify(p), m, l, S, u, JSON.stringify(f)])
}
var Dc = {
    x: {
        [Js.Backward]: !1,
        [Js.Forward]: !1
    },
    y: {
        [Js.Backward]: !1,
        [Js.Forward]: !1
    }
};

function Oc(e) {
    let {
        delta: t,
        disabled: n
    } = e, r = Ko(t);
    return Wo(e => {
        if (n || !r || !e) return Dc;
        let i = {
            x: Math.sign(t.x - r.x),
            y: Math.sign(t.y - r.y)
        };
        return {
            x: {
                [Js.Backward]: e.x[Js.Backward] || i.x === -1,
                [Js.Forward]: e.x[Js.Forward] || i.x === 1
            },
            y: {
                [Js.Backward]: e.y[Js.Backward] || i.y === -1,
                [Js.Forward]: e.y[Js.Forward] || i.y === 1
            }
        }
    }, [n, t, r])
}

function kc(e, t) {
    let n = t == null ? void 0 : e.get(t),
        r = n ? n.node.current : null;
    return Wo(e => t == null ? null : r ? ? e ? ? null, [r, t])
}

function Ac(e, t) {
    return (0, b.useMemo)(() => e.reduce((e, n) => {
        let {
            sensor: r
        } = n, i = r.activators.map(e => ({
            eventName: e.eventName,
            handler: t(e.handler, n)
        }));
        return [...e, ...i]
    }, []), [e, t])
}
var jc;
(function(e) {
    e[e.Always = 0] = `Always`, e[e.BeforeDragging = 1] = `BeforeDragging`, e[e.WhileDragging = 2] = `WhileDragging`
})(jc || = {});
var Mc;
(function(e) {
    e.Optimized = `optimized`
})(Mc || = {});
var Nc = new Map;

function Pc(e, t) {
    let {
        dragging: n,
        dependencies: r,
        config: i
    } = t, [a, o] = (0, b.useState)(null), {
        frequency: s,
        measure: c,
        strategy: l
    } = i, u = (0, b.useRef)(e), d = g(), f = Uo(d), p = (0, b.useCallback)(function(e) {
        e === void 0 && (e = []), !f.current && o(t => t === null ? e : t.concat(e.filter(e => !t.includes(e))))
    }, [f]), m = (0, b.useRef)(null), h = Wo(t => {
        if (d && !n) return Nc;
        if (!t || t === Nc || u.current !== e || a != null) {
            let t = new Map;
            for (let n of e) {
                if (!n) continue;
                if (a && a.length > 0 && !a.includes(n.id) && n.rect.current) {
                    t.set(n.id, n.rect.current);
                    continue
                }
                let e = n.node.current,
                    r = e ? new ac(c(e), e) : null;
                n.rect.current = r, r && t.set(n.id, r)
            }
            return t
        }
        return t
    }, [e, a, n, d, c]);
    return (0, b.useEffect)(() => {
        u.current = e
    }, [e]), (0, b.useEffect)(() => {
        d || p()
    }, [n, d]), (0, b.useEffect)(() => {
        a && a.length > 0 && o(null)
    }, [JSON.stringify(a)]), (0, b.useEffect)(() => {
        d || typeof s != `number` || m.current !== null || (m.current = setTimeout(() => {
            p(), m.current = null
        }, s))
    }, [s, d, p, ...r]), {
        droppableRects: h,
        measureDroppableContainers: p,
        measuringScheduled: a != null
    };

    function g() {
        switch (l) {
            case jc.Always:
                return !1;
            case jc.BeforeDragging:
                return n;
            default:
                return !n
        }
    }
}

function Fc(e, t) {
    return Wo(n => e ? n || (typeof t == `function` ? t(e) : e) : null, [t, e])
}

function Ic(e, t) {
    return Fc(e, t)
}

function Lc(e) {
    let {
        callback: t,
        disabled: n
    } = e, r = Vo(t), i = (0, b.useMemo)(() => {
        if (n || typeof window > `u` || window.MutationObserver === void 0) return;
        let {
            MutationObserver: e
        } = window;
        return new e(r)
    }, [r, n]);
    return (0, b.useEffect)(() => () => i ? .disconnect(), [i]), i
}

function Rc(e) {
    let {
        callback: t,
        disabled: n
    } = e, r = Vo(t), i = (0, b.useMemo)(() => {
        if (n || typeof window > `u` || window.ResizeObserver === void 0) return;
        let {
            ResizeObserver: e
        } = window;
        return new e(r)
    }, [n]);
    return (0, b.useEffect)(() => () => i ? .disconnect(), [i]), i
}

function zc(e) {
    return new ac(Ls(e), e)
}

function Bc(e, t, n) {
    t === void 0 && (t = zc);
    let [r, i] = (0, b.useState)(null);

    function a() {
        i(r => {
            if (!e) return null;
            if (e.isConnected === !1) return r ? ? n ? ? null;
            let i = t(e);
            return JSON.stringify(r) === JSON.stringify(i) ? r : i
        })
    }
    let o = Lc({
            callback(t) {
                if (e)
                    for (let n of t) {
                        let {
                            type: t,
                            target: r
                        } = n;
                        if (t === `childList` && r instanceof HTMLElement && r.contains(e)) {
                            a();
                            break
                        }
                    }
            }
        }),
        s = Rc({
            callback: a
        });
    return Bo(() => {
        a(), e ? (s ? .observe(e), o ? .observe(document.body, {
            childList: !0,
            subtree: !0
        })) : (s ? .disconnect(), o ? .disconnect())
    }, [e]), r
}

function Vc(e) {
    return js(e, Fc(e))
}
var Hc = [];

function Uc(e) {
    let t = (0, b.useRef)(e),
        n = Wo(n => e ? n && n !== Hc && e && t.current && e.parentNode === t.current.parentNode ? n : Hs(e) : Hc, [e]);
    return (0, b.useEffect)(() => {
        t.current = e
    }, [e]), n
}

function Wc(e) {
    let [t, n] = (0, b.useState)(null), r = (0, b.useRef)(e), i = (0, b.useCallback)(e => {
        let t = Ws(e.target);
        t && n(e => e ? (e.set(t, qs(t)), new Map(e)) : null)
    }, []);
    return (0, b.useEffect)(() => {
        let t = r.current;
        if (e !== t) {
            a(t);
            let o = e.map(e => {
                let t = Ws(e);
                return t ? (t.addEventListener(`scroll`, i, {
                    passive: !0
                }), [t, qs(t)]) : null
            }).filter(e => e != null);
            n(o.length ? new Map(o) : null), r.current = e
        }
        return () => {
            a(e), a(t)
        };

        function a(e) {
            e.forEach(e => {
                Ws(e) ? .removeEventListener(`scroll`, i)
            })
        }
    }, [i, e]), (0, b.useMemo)(() => e.length ? t ? Array.from(t.values()).reduce((e, t) => Xo(e, t), ys) : ec(e) : ys, [e, t])
}

function Gc(e, t) {
    t === void 0 && (t = []);
    let n = (0, b.useRef)(null);
    return (0, b.useEffect)(() => {
        n.current = null
    }, t), (0, b.useEffect)(() => {
        let t = e !== ys;
        t && !n.current && (n.current = e), !t && n.current && (n.current = null)
    }, [e]), n.current ? Zo(e, n.current) : ys
}

function Kc(e) {
    (0, b.useEffect)(() => {
        if (!Mo) return;
        let t = e.map(e => {
            let {
                sensor: t
            } = e;
            return t.setup == null ? void 0 : t.setup()
        });
        return () => {
            for (let e of t) e ? .()
        }
    }, e.map(e => {
        let {
            sensor: t
        } = e;
        return t
    }))
}

function qc(e, t) {
    return (0, b.useMemo)(() => e.reduce((e, n) => {
        let {
            eventName: r,
            handler: i
        } = n;
        return e[r] = e => {
            i(e, t)
        }, e
    }, {}), [e, t])
}

function Jc(e) {
    return (0, b.useMemo)(() => e ? zs(e) : null, [e])
}
var G = [];

function Yc(e, t) {
    t === void 0 && (t = Ls);
    let [n] = e, r = Jc(n ? Fo(n) : null), [i, a] = (0, b.useState)(G);

    function o() {
        a(() => e.length ? e.map(e => Ys(e) ? r : new ac(t(e), e)) : G)
    }
    let s = Rc({
        callback: o
    });
    return Bo(() => {
        s ? .disconnect(), o(), e.forEach(e => s ? .observe(e))
    }, [e]), i
}

function Xc(e) {
    if (!e) return null;
    if (e.children.length > 1) return e;
    let t = e.children[0];
    return Lo(t) ? t : e
}

function Zc(e) {
    let {
        measure: t
    } = e, [n, r] = (0, b.useState)(null), i = Rc({
        callback: (0, b.useCallback)(e => {
            for (let {
                    target: n
                } of e)
                if (Lo(n)) {
                    r(e => {
                        let r = t(n);
                        return e ? { ...e,
                            width: r.width,
                            height: r.height
                        } : r
                    });
                    break
                }
        }, [t])
    }), [a, o] = Go((0, b.useCallback)(e => {
        let n = Xc(e);
        i ? .disconnect(), n && i ? .observe(n), r(n ? t(n) : null)
    }, [t, i]));
    return (0, b.useMemo)(() => ({
        nodeRef: a,
        rect: n,
        setRef: o
    }), [n, a, o])
}
var Qc = [{
        sensor: yc,
        options: {}
    }, {
        sensor: mc,
        options: {}
    }],
    $c = {
        current: {}
    },
    el = {
        draggable: {
            measure: Rs
        },
        droppable: {
            measure: Rs,
            strategy: jc.WhileDragging,
            frequency: Mc.Optimized
        },
        dragOverlay: {
            measure: Ls
        }
    },
    tl = class extends Map {
        get(e) {
            return e == null ? void 0 : super.get(e) ? ? void 0
        }
        toArray() {
            return Array.from(this.values())
        }
        getEnabled() {
            return this.toArray().filter(e => {
                let {
                    disabled: t
                } = e;
                return !t
            })
        }
        getNodeFor(e) {
            return this.get(e) ? .node.current ? ? void 0
        }
    },
    nl = {
        activatorEvent: null,
        active: null,
        activeNode: null,
        activeNodeRect: null,
        collisions: null,
        containerNodeRect: null,
        draggableNodes: new Map,
        droppableRects: new Map,
        droppableContainers: new tl,
        over: null,
        dragOverlay: {
            nodeRef: {
                current: null
            },
            rect: null,
            setRef: gs
        },
        scrollableAncestors: [],
        scrollableAncestorRects: [],
        measuringConfiguration: el,
        measureDroppableContainers: gs,
        windowRect: null,
        measuringScheduled: !1
    },
    rl = {
        activatorEvent: null,
        activators: [],
        active: null,
        activeNodeRect: null,
        ariaDescribedById: {
            draggable: ``
        },
        dispatch: gs,
        draggableNodes: new Map,
        over: null,
        measureDroppableContainers: gs
    },
    il = (0, b.createContext)(rl),
    al = (0, b.createContext)(nl);

function ol() {
    return {
        draggable: {
            active: null,
            initialCoordinates: {
                x: 0,
                y: 0
            },
            nodes: new Map,
            translate: {
                x: 0,
                y: 0
            }
        },
        droppable: {
            containers: new tl
        }
    }
}

function sl(e, t) {
    switch (t.type) {
        case hs.DragStart:
            return { ...e,
                draggable: { ...e.draggable,
                    initialCoordinates: t.initialCoordinates,
                    active: t.active
                }
            };
        case hs.DragMove:
            return e.draggable.active == null ? e : { ...e,
                draggable: { ...e.draggable,
                    translate: {
                        x: t.coordinates.x - e.draggable.initialCoordinates.x,
                        y: t.coordinates.y - e.draggable.initialCoordinates.y
                    }
                }
            };
        case hs.DragEnd:
        case hs.DragCancel:
            return { ...e,
                draggable: { ...e.draggable,
                    active: null,
                    initialCoordinates: {
                        x: 0,
                        y: 0
                    },
                    translate: {
                        x: 0,
                        y: 0
                    }
                }
            };
        case hs.RegisterDroppable:
            {
                let {
                    element: n
                } = t,
                {
                    id: r
                } = n,
                i = new tl(e.droppable.containers);
                return i.set(r, n),
                { ...e,
                    droppable: { ...e.droppable,
                        containers: i
                    }
                }
            }
        case hs.SetDroppableDisabled:
            {
                let {
                    id: n,
                    key: r,
                    disabled: i
                } = t,
                a = e.droppable.containers.get(n);
                if (!a || r !== a.key) return e;
                let o = new tl(e.droppable.containers);
                return o.set(n, { ...a,
                    disabled: i
                }),
                { ...e,
                    droppable: { ...e.droppable,
                        containers: o
                    }
                }
            }
        case hs.UnregisterDroppable:
            {
                let {
                    id: n,
                    key: r
                } = t,
                i = e.droppable.containers.get(n);
                if (!i || r !== i.key) return e;
                let a = new tl(e.droppable.containers);
                return a.delete(n),
                { ...e,
                    droppable: { ...e.droppable,
                        containers: a
                    }
                }
            }
        default:
            return e
    }
}

function cl(e) {
    let {
        disabled: t
    } = e, {
        active: n,
        activatorEvent: r,
        draggableNodes: i
    } = (0, b.useContext)(il), a = Ko(r), o = Ko(n ? .id);
    return (0, b.useEffect)(() => {
        if (!t && !r && a && o != null) {
            if (!$o(a) || document.activeElement === a.target) return;
            let e = i.get(o);
            if (!e) return;
            let {
                activatorNode: t,
                node: n
            } = e;
            if (!t.current && !n.current) return;
            requestAnimationFrame(() => {
                for (let e of [t.current, n.current]) {
                    if (!e) continue;
                    let t = is(e);
                    if (t) {
                        t.focus();
                        break
                    }
                }
            })
        }
    }, [r, t, i, o, a]), null
}

function ll(e, t) {
    let {
        transform: n,
        ...r
    } = t;
    return e != null && e.length ? e.reduce((e, t) => t({
        transform: e,
        ...r
    }), n) : n
}

function ul(e) {
    return (0, b.useMemo)(() => ({
        draggable: { ...el.draggable,
            ...e ? .draggable
        },
        droppable: { ...el.droppable,
            ...e ? .droppable
        },
        dragOverlay: { ...el.dragOverlay,
            ...e ? .dragOverlay
        }
    }), [e ? .draggable, e ? .droppable, e ? .dragOverlay])
}

function dl(e) {
    let {
        activeNode: t,
        measure: n,
        initialRect: r,
        config: i = !0
    } = e, a = (0, b.useRef)(!1), {
        x: o,
        y: s
    } = typeof i == `boolean` ? {
        x: i,
        y: i
    } : i;
    Bo(() => {
        if (!o && !s || !t) {
            a.current = !1;
            return
        }
        if (a.current || !r) return;
        let e = t ? .node.current;
        if (!e || e.isConnected === !1) return;
        let i = js(n(e), r);
        if (o || (i.x = 0), s || (i.y = 0), a.current = !0, Math.abs(i.x) > 0 || Math.abs(i.y) > 0) {
            let t = Us(e);
            t && t.scrollBy({
                top: i.y,
                left: i.x
            })
        }
    }, [t, o, s, r, n])
}
var fl = (0, b.createContext)({ ...ys,
        scaleX: 1,
        scaleY: 1
    }),
    pl;
(function(e) {
    e[e.Uninitialized = 0] = `Uninitialized`, e[e.Initializing = 1] = `Initializing`, e[e.Initialized = 2] = `Initialized`
})(pl || = {});
var ml = (0, b.memo)(function(e) {
        let {
            id: t,
            accessibility: n,
            autoScroll: r = !0,
            children: i,
            sensors: a = Qc,
            collisionDetection: o = ks,
            measuring: s,
            modifiers: c,
            ...l
        } = e, [u, d] = (0, b.useReducer)(sl, void 0, ol), [f, p] = ds(), [m, h] = (0, b.useState)(pl.Uninitialized), g = m === pl.Initialized, {
            draggable: {
                active: _,
                nodes: v,
                translate: y
            },
            droppable: {
                containers: x
            }
        } = u, S = _ == null ? null : v.get(_), C = (0, b.useRef)({
            initial: null,
            translated: null
        }), w = (0, b.useMemo)(() => _ == null ? null : {
            id: _,
            data: S ? .data ? ? $c,
            rect: C
        }, [_, S]), T = (0, b.useRef)(null), [E, D] = (0, b.useState)(null), [O, k] = (0, b.useState)(null), A = Uo(l, Object.values(l)), ee = Jo(`DndDescribedBy`, t), te = (0, b.useMemo)(() => x.getEnabled(), [x]), j = ul(s), {
            droppableRects: M,
            measureDroppableContainers: ne,
            measuringScheduled: re
        } = Pc(te, {
            dragging: g,
            dependencies: [y.x, y.y],
            config: j.droppable
        }), N = kc(v, _), P = (0, b.useMemo)(() => O ? ts(O) : null, [O]), ie = Ne(), ae = Ic(N, j.draggable.measure);
        dl({
            activeNode: _ == null ? null : v.get(_),
            config: ie.layoutShiftCompensation,
            initialRect: ae,
            measure: j.draggable.measure
        });
        let F = Bc(N, j.draggable.measure, ae),
            oe = Bc(N ? N.parentElement : null),
            se = (0, b.useRef)({
                activatorEvent: null,
                active: null,
                activeNode: N,
                collisionRect: null,
                collisions: null,
                droppableRects: M,
                draggableNodes: v,
                draggingNode: null,
                draggingNodeRect: null,
                droppableContainers: x,
                over: null,
                scrollableAncestors: [],
                scrollAdjustedTranslate: null
            }),
            ce = x.getNodeFor(se.current.over ? .id),
            I = Zc({
                measure: j.dragOverlay.measure
            }),
            le = I.nodeRef.current ? ? N,
            ue = g ? I.rect ? ? F : null,
            de = !!(I.nodeRef.current && I.rect),
            fe = Vc(de ? null : F),
            pe = Jc(le ? Fo(le) : null),
            me = Uc(g ? ce ? ? N : null),
            he = Yc(me),
            ge = ll(c, {
                transform: {
                    x: y.x - fe.x,
                    y: y.y - fe.y,
                    scaleX: 1,
                    scaleY: 1
                },
                activatorEvent: O,
                active: w,
                activeNodeRect: F,
                containerNodeRect: oe,
                draggingNodeRect: ue,
                over: se.current.over,
                overlayNodeRect: I.rect,
                scrollableAncestors: me,
                scrollableAncestorRects: he,
                windowRect: pe
            }),
            _e = P ? Xo(P, y) : null,
            ve = Wc(me),
            ye = Gc(ve),
            be = Gc(ve, [F]),
            xe = Xo(ge, ye),
            Se = ue ? Ns(ue, ge) : null,
            Ce = w && Se ? o({
                active: w,
                collisionRect: Se,
                droppableRects: M,
                droppableContainers: te,
                pointerCoordinates: _e
            }) : null,
            we = ws(Ce, `id`),
            [Te, Ee] = (0, b.useState)(null),
            De = As(de ? ge : Xo(ge, be), Te ? .rect ? ? null, F),
            Oe = (0, b.useRef)(null),
            ke = (0, b.useCallback)((e, t) => {
                let {
                    sensor: n,
                    options: r
                } = t;
                if (T.current == null) return;
                let i = v.get(T.current);
                if (!i) return;
                let a = e.nativeEvent,
                    o = new n({
                        active: T.current,
                        activeNode: i,
                        event: a,
                        options: r,
                        context: se,
                        onAbort(e) {
                            if (!v.get(e)) return;
                            let {
                                onDragAbort: t
                            } = A.current, n = {
                                id: e
                            };
                            t ? .(n), f({
                                type: `onDragAbort`,
                                event: n
                            })
                        },
                        onPending(e, t, n, r) {
                            if (!v.get(e)) return;
                            let {
                                onDragPending: i
                            } = A.current, a = {
                                id: e,
                                constraint: t,
                                initialCoordinates: n,
                                offset: r
                            };
                            i ? .(a), f({
                                type: `onDragPending`,
                                event: a
                            })
                        },
                        onStart(e) {
                            let t = T.current;
                            if (t == null) return;
                            let n = v.get(t);
                            if (!n) return;
                            let {
                                onDragStart: r
                            } = A.current, i = {
                                activatorEvent: a,
                                active: {
                                    id: t,
                                    data: n.data,
                                    rect: C
                                }
                            };
                            (0, Pe.unstable_batchedUpdates)(() => {
                                r ? .(i), h(pl.Initializing), d({
                                    type: hs.DragStart,
                                    initialCoordinates: e,
                                    active: t
                                }), f({
                                    type: `onDragStart`,
                                    event: i
                                }), D(Oe.current), k(a)
                            })
                        },
                        onMove(e) {
                            d({
                                type: hs.DragMove,
                                coordinates: e
                            })
                        },
                        onEnd: s(hs.DragEnd),
                        onCancel: s(hs.DragCancel)
                    });
                Oe.current = o;

                function s(e) {
                    return async function() {
                        let {
                            active: t,
                            collisions: n,
                            over: r,
                            scrollAdjustedTranslate: i
                        } = se.current, o = null;
                        if (t && i) {
                            let {
                                cancelDrop: s
                            } = A.current;
                            o = {
                                activatorEvent: a,
                                active: t,
                                collisions: n,
                                delta: i,
                                over: r
                            }, e === hs.DragEnd && typeof s == `function` && await Promise.resolve(s(o)) && (e = hs.DragCancel)
                        }
                        T.current = null, (0, Pe.unstable_batchedUpdates)(() => {
                            d({
                                type: e
                            }), h(pl.Uninitialized), Ee(null), D(null), k(null), Oe.current = null;
                            let t = e === hs.DragEnd ? `onDragEnd` : `onDragCancel`;
                            if (o) {
                                let e = A.current[t];
                                e ? .(o), f({
                                    type: t,
                                    event: o
                                })
                            }
                        })
                    }
                }
            }, [v]),
            Ae = Ac(a, (0, b.useCallback)((e, t) => (n, r) => {
                let i = n.nativeEvent,
                    a = v.get(r);
                if (T.current !== null || !a || i.dndKit || i.defaultPrevented) return;
                let o = {
                    active: a
                };
                e(n, t.options, o) === !0 && (i.dndKit = {
                    capturedBy: t.sensor
                }, T.current = r, ke(n, t))
            }, [v, ke]));
        Kc(a), Bo(() => {
            F && m === pl.Initializing && h(pl.Initialized)
        }, [F, m]), (0, b.useEffect)(() => {
            let {
                onDragMove: e
            } = A.current, {
                active: t,
                activatorEvent: n,
                collisions: r,
                over: i
            } = se.current;
            if (!t || !n) return;
            let a = {
                active: t,
                activatorEvent: n,
                collisions: r,
                delta: {
                    x: xe.x,
                    y: xe.y
                },
                over: i
            };
            (0, Pe.unstable_batchedUpdates)(() => {
                e ? .(a), f({
                    type: `onDragMove`,
                    event: a
                })
            })
        }, [xe.x, xe.y]), (0, b.useEffect)(() => {
            let {
                active: e,
                activatorEvent: t,
                collisions: n,
                droppableContainers: r,
                scrollAdjustedTranslate: i
            } = se.current;
            if (!e || T.current == null || !t || !i) return;
            let {
                onDragOver: a
            } = A.current, o = r.get(we), s = o && o.rect.current ? {
                id: o.id,
                rect: o.rect.current,
                data: o.data,
                disabled: o.disabled
            } : null, c = {
                active: e,
                activatorEvent: t,
                collisions: n,
                delta: {
                    x: i.x,
                    y: i.y
                },
                over: s
            };
            (0, Pe.unstable_batchedUpdates)(() => {
                Ee(s), a ? .(c), f({
                    type: `onDragOver`,
                    event: c
                })
            })
        }, [we]), Bo(() => {
            se.current = {
                activatorEvent: O,
                active: w,
                activeNode: N,
                collisionRect: Se,
                collisions: Ce,
                droppableRects: M,
                draggableNodes: v,
                draggingNode: le,
                draggingNodeRect: ue,
                droppableContainers: x,
                over: Te,
                scrollableAncestors: me,
                scrollAdjustedTranslate: xe
            }, C.current = {
                initial: ue,
                translated: Se
            }
        }, [w, N, Ce, Se, v, le, ue, M, x, Te, me, xe]), Ec({ ...ie,
            delta: y,
            draggingRect: Se,
            pointerCoordinates: _e,
            scrollableAncestors: me,
            scrollableAncestorRects: he
        });
        let je = (0, b.useMemo)(() => ({
                active: w,
                activeNode: N,
                activeNodeRect: F,
                activatorEvent: O,
                collisions: Ce,
                containerNodeRect: oe,
                dragOverlay: I,
                draggableNodes: v,
                droppableContainers: x,
                droppableRects: M,
                over: Te,
                measureDroppableContainers: ne,
                scrollableAncestors: me,
                scrollableAncestorRects: he,
                measuringConfiguration: j,
                measuringScheduled: re,
                windowRect: pe
            }), [w, N, F, O, Ce, oe, I, v, x, M, Te, ne, me, he, j, re, pe]),
            Me = (0, b.useMemo)(() => ({
                activatorEvent: O,
                activators: Ae,
                active: w,
                activeNodeRect: F,
                ariaDescribedById: {
                    draggable: ee
                },
                dispatch: d,
                draggableNodes: v,
                over: Te,
                measureDroppableContainers: ne
            }), [O, Ae, w, F, d, ee, v, Te, ne]);
        return b.createElement(ls.Provider, {
            value: p
        }, b.createElement(il.Provider, {
            value: Me
        }, b.createElement(al.Provider, {
            value: je
        }, b.createElement(fl.Provider, {
            value: De
        }, i)), b.createElement(cl, {
            disabled: n ? .restoreFocus === !1
        })), b.createElement(ms, { ...n,
            hiddenTextDescribedById: ee
        }));

        function Ne() {
            let e = E ? .autoScrollEnabled === !1,
                t = typeof r == `object` ? r.enabled === !1 : r === !1,
                n = g && !e && !t;
            return typeof r == `object` ? { ...r,
                enabled: n
            } : {
                enabled: n
            }
        }
    }),
    hl = (0, b.createContext)(null),
    gl = `button`,
    _l = `Draggable`;

function vl(e) {
    let {
        id: t,
        data: n,
        disabled: r = !1,
        attributes: i
    } = e, a = Jo(_l), {
        activators: o,
        activatorEvent: s,
        active: c,
        activeNodeRect: l,
        ariaDescribedById: u,
        draggableNodes: d,
        over: f
    } = (0, b.useContext)(il), {
        role: p = gl,
        roleDescription: m = `draggable`,
        tabIndex: h = 0
    } = i ? ? {}, g = c ? .id === t, _ = (0, b.useContext)(g ? fl : hl), [v, y] = Go(), [x, S] = Go(), C = qc(o, t), w = Uo(n);
    return Bo(() => (d.set(t, {
        id: t,
        key: a,
        node: v,
        activatorNode: x,
        data: w
    }), () => {
        let e = d.get(t);
        e && e.key === a && d.delete(t)
    }), [d, t]), {
        active: c,
        activatorEvent: s,
        activeNodeRect: l,
        attributes: (0, b.useMemo)(() => ({
            role: p,
            tabIndex: h,
            "aria-disabled": r,
            "aria-pressed": g && p === gl ? !0 : void 0,
            "aria-roledescription": m,
            "aria-describedby": u.draggable
        }), [r, p, h, g, m, u.draggable]),
        isDragging: g,
        listeners: r ? void 0 : C,
        node: v,
        over: f,
        setNodeRef: y,
        setActivatorNodeRef: S,
        transform: _
    }
}

function yl() {
    return (0, b.useContext)(al)
}
var bl = `Droppable`,
    xl = {
        timeout: 25
    };

function Sl(e) {
    let {
        data: t,
        disabled: n = !1,
        id: r,
        resizeObserverConfig: i
    } = e, a = Jo(bl), {
        active: o,
        dispatch: s,
        over: c,
        measureDroppableContainers: l
    } = (0, b.useContext)(il), u = (0, b.useRef)({
        disabled: n
    }), d = (0, b.useRef)(!1), f = (0, b.useRef)(null), p = (0, b.useRef)(null), {
        disabled: m,
        updateMeasurementsFor: h,
        timeout: g
    } = { ...xl,
        ...i
    }, _ = Uo(h ? ? r), v = Rc({
        callback: (0, b.useCallback)(() => {
            if (!d.current) {
                d.current = !0;
                return
            }
            p.current != null && clearTimeout(p.current), p.current = setTimeout(() => {
                l(Array.isArray(_.current) ? _.current : [_.current]), p.current = null
            }, g)
        }, [g]),
        disabled: m || !o
    }), [y, x] = Go((0, b.useCallback)((e, t) => {
        v && (t && (v.unobserve(t), d.current = !1), e && v.observe(e))
    }, [v])), S = Uo(t);
    return (0, b.useEffect)(() => {
        !v || !y.current || (v.disconnect(), d.current = !1, v.observe(y.current))
    }, [y, v]), (0, b.useEffect)(() => (s({
        type: hs.RegisterDroppable,
        element: {
            id: r,
            key: a,
            disabled: n,
            node: y,
            rect: f,
            data: S
        }
    }), () => s({
        type: hs.UnregisterDroppable,
        key: a,
        id: r
    })), [r]), (0, b.useEffect)(() => {
        n !== u.current.disabled && (s({
            type: hs.SetDroppableDisabled,
            id: r,
            key: a,
            disabled: n
        }), u.current.disabled = n)
    }, [r, a, n, s]), {
        active: o,
        rect: f,
        isOver: c ? .id === r,
        node: y,
        over: c,
        setNodeRef: x
    }
}

function Cl(e, t, n) {
    let r = e.slice();
    return r.splice(n < 0 ? r.length + n : n, 0, r.splice(t, 1)[0]), r
}

function wl(e, t) {
    return e.reduce((e, n, r) => {
        let i = t.get(n);
        return i && (e[r] = i), e
    }, Array(e.length))
}

function Tl(e) {
    return e !== null && e >= 0
}

function El(e, t) {
    if (e === t) return !0;
    if (e.length !== t.length) return !1;
    for (let n = 0; n < e.length; n++)
        if (e[n] !== t[n]) return !1;
    return !0
}

function Dl(e) {
    return typeof e == `boolean` ? {
        draggable: e,
        droppable: e
    } : e
}
var Ol = e => {
        let {
            rects: t,
            activeIndex: n,
            overIndex: r,
            index: i
        } = e, a = Cl(t, r, n), o = t[i], s = a[i];
        return !s || !o ? null : {
            x: s.left - o.left,
            y: s.top - o.top,
            scaleX: s.width / o.width,
            scaleY: s.height / o.height
        }
    },
    kl = {
        scaleX: 1,
        scaleY: 1
    },
    Al = e => {
        let {
            activeIndex: t,
            activeNodeRect: n,
            index: r,
            rects: i,
            overIndex: a
        } = e, o = i[t] ? ? n;
        if (!o) return null;
        if (r === t) {
            let e = i[a];
            return e ? {
                x: 0,
                y: t < a ? e.top + e.height - (o.top + o.height) : e.top - o.top,
                ...kl
            } : null
        }
        let s = jl(i, r, t);
        return r > t && r <= a ? {
            x: 0,
            y: -o.height - s,
            ...kl
        } : r < t && r >= a ? {
            x: 0,
            y: o.height + s,
            ...kl
        } : {
            x: 0,
            y: 0,
            ...kl
        }
    };

function jl(e, t, n) {
    let r = e[t],
        i = e[t - 1],
        a = e[t + 1];
    return r ? n < t ? i ? r.top - (i.top + i.height) : a ? a.top - (r.top + r.height) : 0 : a ? a.top - (r.top + r.height) : i ? r.top - (i.top + i.height) : 0 : 0
}
var Ml = `Sortable`,
    Nl = b.createContext({
        activeIndex: -1,
        containerId: Ml,
        disableTransforms: !1,
        items: [],
        overIndex: -1,
        useDragOverlay: !1,
        sortedRects: [],
        strategy: Ol,
        disabled: {
            draggable: !1,
            droppable: !1
        }
    });

function Pl(e) {
    let {
        children: t,
        id: n,
        items: r,
        strategy: i = Ol,
        disabled: a = !1
    } = e, {
        active: o,
        dragOverlay: s,
        droppableRects: c,
        over: l,
        measureDroppableContainers: u
    } = yl(), d = Jo(Ml, n), f = s.rect !== null, p = (0, b.useMemo)(() => r.map(e => typeof e == `object` && `id` in e ? e.id : e), [r]), m = o != null, h = o ? p.indexOf(o.id) : -1, g = l ? p.indexOf(l.id) : -1, _ = (0, b.useRef)(p), v = !El(p, _.current), y = g !== -1 && h === -1 || v, x = Dl(a);
    Bo(() => {
        v && m && u(p)
    }, [v, p, m, u]), (0, b.useEffect)(() => {
        _.current = p
    }, [p]);
    let S = (0, b.useMemo)(() => ({
        activeIndex: h,
        containerId: d,
        disabled: x,
        disableTransforms: y,
        items: p,
        overIndex: g,
        useDragOverlay: f,
        sortedRects: wl(p, c),
        strategy: i
    }), [h, d, x.draggable, x.droppable, y, p, g, c, f, i]);
    return b.createElement(Nl.Provider, {
        value: S
    }, t)
}
var Fl = e => {
        let {
            id: t,
            items: n,
            activeIndex: r,
            overIndex: i
        } = e;
        return Cl(n, r, i).indexOf(t)
    },
    Il = e => {
        let {
            containerId: t,
            isSorting: n,
            wasDragging: r,
            index: i,
            items: a,
            newIndex: o,
            previousItems: s,
            previousContainerId: c,
            transition: l
        } = e;
        return !l || !r || s !== a && i === o ? !1 : n ? !0 : o !== i && t === c
    },
    Ll = {
        duration: 200,
        easing: `ease`
    },
    Rl = `transform`,
    zl = ns.Transition.toString({
        property: Rl,
        duration: 0,
        easing: `linear`
    }),
    Bl = {
        roleDescription: `sortable`
    };

function Vl(e) {
    let {
        disabled: t,
        index: n,
        node: r,
        rect: i
    } = e, [a, o] = (0, b.useState)(null), s = (0, b.useRef)(n);
    return Bo(() => {
        if (!t && n !== s.current && r.current) {
            let e = i.current;
            if (e) {
                let t = Ls(r.current, {
                        ignoreTransform: !0
                    }),
                    n = {
                        x: e.left - t.left,
                        y: e.top - t.top,
                        scaleX: e.width / t.width,
                        scaleY: e.height / t.height
                    };
                (n.x || n.y) && o(n)
            }
        }
        n !== s.current && (s.current = n)
    }, [t, n, r, i]), (0, b.useEffect)(() => {
        a && o(null)
    }, [a]), a
}

function Hl(e) {
    let {
        animateLayoutChanges: t = Il,
        attributes: n,
        disabled: r,
        data: i,
        getNewIndex: a = Fl,
        id: o,
        strategy: s,
        resizeObserverConfig: c,
        transition: l = Ll
    } = e, {
        items: u,
        containerId: d,
        activeIndex: f,
        disabled: p,
        disableTransforms: m,
        sortedRects: h,
        overIndex: g,
        useDragOverlay: _,
        strategy: v
    } = (0, b.useContext)(Nl), y = Ul(r, p), x = u.indexOf(o), S = (0, b.useMemo)(() => ({
        sortable: {
            containerId: d,
            index: x,
            items: u
        },
        ...i
    }), [d, i, x, u]), C = (0, b.useMemo)(() => u.slice(u.indexOf(o)), [u, o]), {
        rect: w,
        node: T,
        isOver: E,
        setNodeRef: D
    } = Sl({
        id: o,
        data: S,
        disabled: y.droppable,
        resizeObserverConfig: {
            updateMeasurementsFor: C,
            ...c
        }
    }), {
        active: O,
        activatorEvent: k,
        activeNodeRect: A,
        attributes: ee,
        setNodeRef: te,
        listeners: j,
        isDragging: M,
        over: ne,
        setActivatorNodeRef: re,
        transform: N
    } = vl({
        id: o,
        data: S,
        attributes: { ...Bl,
            ...n
        },
        disabled: y.draggable
    }), P = jo(D, te), ie = !!O, ae = ie && !m && Tl(f) && Tl(g), F = !_ && M, oe = ae ? (F && ae ? N : null) ? ? (s ? ? v)({
        rects: h,
        activeNodeRect: A,
        activeIndex: f,
        overIndex: g,
        index: x
    }) : null, se = Tl(f) && Tl(g) ? a({
        id: o,
        items: u,
        activeIndex: f,
        overIndex: g
    }) : x, ce = O ? .id, I = (0, b.useRef)({
        activeId: ce,
        items: u,
        newIndex: se,
        containerId: d
    }), le = u !== I.current.items, ue = t({
        active: O,
        containerId: d,
        isDragging: M,
        isSorting: ie,
        id: o,
        index: x,
        items: u,
        newIndex: I.current.newIndex,
        previousItems: I.current.items,
        previousContainerId: I.current.containerId,
        transition: l,
        wasDragging: I.current.activeId != null
    }), de = Vl({
        disabled: !ue,
        index: x,
        node: T,
        rect: w
    });
    return (0, b.useEffect)(() => {
        ie && I.current.newIndex !== se && (I.current.newIndex = se), d !== I.current.containerId && (I.current.containerId = d), u !== I.current.items && (I.current.items = u)
    }, [ie, se, d, u]), (0, b.useEffect)(() => {
        if (ce === I.current.activeId) return;
        if (ce && !I.current.activeId) {
            I.current.activeId = ce;
            return
        }
        let e = setTimeout(() => {
            I.current.activeId = ce
        }, 50);
        return () => clearTimeout(e)
    }, [ce]), {
        active: O,
        activeIndex: f,
        attributes: ee,
        data: S,
        rect: w,
        index: x,
        newIndex: se,
        items: u,
        isOver: E,
        isSorting: ie,
        isDragging: M,
        listeners: j,
        node: T,
        overIndex: g,
        over: ne,
        setNodeRef: P,
        setActivatorNodeRef: re,
        setDroppableNodeRef: D,
        setDraggableNodeRef: te,
        transform: de ? ? oe,
        transition: fe()
    };

    function fe() {
        if (de || le && I.current.newIndex === x) return zl;
        if (!(F && !$o(k) || !l) && (ie || ue)) return ns.Transition.toString({ ...l,
            property: Rl
        })
    }
}

function Ul(e, t) {
    return typeof e == `boolean` ? {
        draggable: e,
        droppable: !1
    } : {
        draggable: e ? .draggable ? ? t.draggable,
        droppable: e ? .droppable ? ? t.droppable
    }
}

function Wl(e) {
    if (!e) return !1;
    let t = e.data.current;
    return !!(t && `sortable` in t && typeof t.sortable == `object` && `containerId` in t.sortable && `items` in t.sortable && `index` in t.sortable)
}
var Gl = [U.Down, U.Right, U.Up, U.Left],
    Kl = (e, t) => {
        let {
            context: {
                active: n,
                collisionRect: r,
                droppableRects: i,
                droppableContainers: a,
                over: o,
                scrollableAncestors: s
            }
        } = t;
        if (Gl.includes(e.code)) {
            if (e.preventDefault(), !n || !r) return;
            let t = [];
            a.getEnabled().forEach(n => {
                if (!n || n != null && n.disabled) return;
                let a = i.get(n.id);
                if (a) switch (e.code) {
                    case U.Down:
                        r.top < a.top && t.push(n);
                        break;
                    case U.Up:
                        r.top > a.top && t.push(n);
                        break;
                    case U.Left:
                        r.left > a.left && t.push(n);
                        break;
                    case U.Right:
                        r.left < a.left && t.push(n);
                        break
                }
            });
            let c = Ds({
                    active: n,
                    collisionRect: r,
                    droppableRects: i,
                    droppableContainers: t,
                    pointerCoordinates: null
                }),
                l = ws(c, `id`);
            if (l === o ? .id && c.length > 1 && (l = c[1].id), l != null) {
                let e = a.get(n.id),
                    t = a.get(l),
                    o = t ? i.get(t.id) : null,
                    c = t ? .node.current;
                if (c && o && e && t) {
                    let n = Hs(c).some((e, t) => s[t] !== e),
                        i = ql(e, t),
                        a = Jl(e, t),
                        l = n || !i ? {
                            x: 0,
                            y: 0
                        } : {
                            x: a ? r.width - o.width : 0,
                            y: a ? r.height - o.height : 0
                        },
                        u = {
                            x: o.left,
                            y: o.top
                        };
                    return l.x && l.y ? u : Zo(u, l)
                }
            }
        }
    };

function ql(e, t) {
    return !Wl(e) || !Wl(t) ? !1 : e.data.current.sortable.containerId === t.data.current.sortable.containerId
}

function Jl(e, t) {
    return !Wl(e) || !Wl(t) || !ql(e, t) ? !1 : e.data.current.sortable.index < t.data.current.sortable.index
}

function Yl(e) {
    let t = Math.round(e);
    return `${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`
}

function Xl({
    clip: e,
    index: t
}) {
    let {
        dict: n
    } = Vi(), r = H(e => e.setCaption), i = H(e => e.removeClip), a = H(e => e.setRank), o = H(e => e.clips.length), {
        attributes: s,
        listeners: c,
        setNodeRef: l,
        transform: u,
        transition: d,
        isDragging: f
    } = Hl({
        id: e.id
    });
    return (0, y.jsxs)(`div`, {
        ref: l,
        className: `clip${f?` clip--dragging`:``}`,
        style: {
            transform: ns.Transform.toString(u),
            transition: d
        },
        "data-testid": `clip`,
        children: [(0, y.jsx)(`button`, {
            className: `clip__handle`,
            "aria-label": `${n.clips.rank} ${t+1}`,
            ...s,
            ...c,
            children: `⠿`
        }), (0, y.jsx)(`span`, {
            className: `clip__pos`,
            children: String(t + 1).padStart(2, `0`)
        }), (0, y.jsx)(`label`, {
            className: `clip__rank-badge`,
            title: n.clips.rank,
            children: (0, y.jsx)(`select`, {
                value: e.rank,
                onChange: t => a(e.id, Number(t.target.value)),
                "aria-label": n.clips.rank,
                "data-testid": `rank-select`,
                children: Array.from({
                    length: o
                }, (e, t) => (0, y.jsxs)(`option`, {
                    value: t + 1,
                    children: [`#`, t + 1]
                }, t))
            })
        }), e.thumbnail ? (0, y.jsx)(`img`, {
            className: `clip__thumb`,
            src: e.thumbnail,
            alt: e.caption || `#${e.rank}`
        }) : (0, y.jsx)(`div`, {
            className: `clip__thumb`
        }), (0, y.jsxs)(`div`, {
            className: `clip__body`,
            children: [(0, y.jsx)(`input`, {
                className: `input`,
                value: e.caption,
                placeholder: n.clips.captionPlaceholder,
                onChange: t => r(e.id, t.target.value),
                "data-testid": `caption-input`
            }), (0, y.jsx)(`div`, {
                className: `clip__meta`,
                children: Yl(e.duration)
            })]
        }), (0, y.jsx)(`button`, {
            className: `clip__remove`,
            onClick: () => i(e.id),
            "aria-label": n.clips.remove,
            children: `×`
        })]
    })
}

function Zl() {
    let {
        dict: e
    } = Vi(), t = H(e => e.clips), n = H(e => e.setClipOrder), r = H(e => e.shuffle), i = H(e => e.resetProject), a = vs(_s(yc, {
        activationConstraint: {
            distance: 4
        }
    }), _s(mc, {
        coordinateGetter: Kl
    }));
    return (0, y.jsxs)(`div`, {
        className: `panel`,
        "data-testid": `clip-list`,
        children: [(0, y.jsxs)(`div`, {
            className: `clips__head`,
            children: [(0, y.jsx)(`h2`, {
                className: `panel__title`,
                style: {
                    margin: 0
                },
                children: e.clips.heading
            }), (0, y.jsxs)(`div`, {
                style: {
                    display: `flex`,
                    gap: 8
                },
                children: [t.length > 1 && (0, y.jsxs)(`button`, {
                    className: `btn btn--ghost btn--sm`,
                    onClick: r,
                    "data-testid": `shuffle`,
                    children: [(0, y.jsx)(yo, {}), ` `, e.clips.shuffle]
                }), t.length > 0 && (0, y.jsx)(`button`, {
                    className: `btn btn--ghost btn--sm`,
                    onClick: () => {
                        window.confirm(e.clips.clearConfirm) && i()
                    },
                    "data-testid": `clear-all`,
                    children: e.clips.clearAll
                })]
            })]
        }), t.length === 0 ? (0, y.jsx)(`p`, {
            className: `note`,
            children: e.clips.empty
        }) : (0, y.jsxs)(y.Fragment, {
            children: [(0, y.jsx)(`p`, {
                className: `note`,
                style: {
                    marginTop: 0
                },
                children: e.clips.reorderHint
            }), (0, y.jsx)(ml, {
                sensors: a,
                collisionDetection: Es,
                onDragEnd: e => {
                    let {
                        active: r,
                        over: i
                    } = e;
                    if (!i || r.id === i.id) return;
                    let a = t.map(e => e.id),
                        o = a.indexOf(r.id),
                        s = a.indexOf(i.id);
                    n(Cl(a, o, s))
                },
                children: (0, y.jsx)(Pl, {
                    items: t.map(e => e.id),
                    strategy: Al,
                    children: (0, y.jsx)(`div`, {
                        style: {
                            display: `flex`,
                            flexDirection: `column`,
                            gap: 10
                        },
                        children: t.map((e, t) => (0, y.jsx)(Xl, {
                            clip: e,
                            index: t
                        }, e.id))
                    })
                })
            })]
        })]
    })
}

function Ql({
    label: e,
    right: t,
    children: n
}) {
    return (0, y.jsxs)(`div`, {
        className: `field`,
        children: [(0, y.jsxs)(`div`, {
            className: `field__label`,
            children: [(0, y.jsx)(`span`, {
                children: e
            }), t]
        }), n]
    })
}

function $l({
    label: e,
    value: t,
    min: n,
    max: r,
    step: i = 1,
    suffix: a = ``,
    onChange: o
}) {
    return (0, y.jsx)(Ql, {
        label: e,
        right: (0, y.jsxs)(`span`, {
            children: [t, a]
        }),
        children: (0, y.jsx)(`input`, {
            type: `range`,
            min: n,
            max: r,
            step: i,
            value: t,
            onChange: e => o(Number(e.target.value))
        })
    })
}

function eu({
    label: e,
    value: t,
    onChange: n
}) {
    let r = t.toLowerCase();
    return (0, y.jsx)(Ql, {
        label: e,
        children: (0, y.jsxs)(`div`, {
            className: `swatches`,
            children: [Ai.map(e => (0, y.jsx)(`button`, {
                type: `button`,
                className: `swatch${r===e?` swatch--on`:``}`,
                style: {
                    background: e
                },
                onClick: () => n(e),
                "aria-label": e
            }, e)), (0, y.jsx)(`span`, {
                className: `swatch__custom`,
                title: `Custom color`,
                children: (0, y.jsx)(`input`, {
                    type: `color`,
                    value: t,
                    onChange: e => n(e.target.value),
                    "aria-label": `${e} custom`
                })
            }), (0, y.jsx)(`span`, {
                className: `swatch__hex`,
                children: t
            })]
        })
    })
}

function tu({
    label: e,
    value: t,
    onChange: n
}) {
    return (0, y.jsx)(Ql, {
        label: e,
        children: (0, y.jsx)(`select`, {
            className: `select`,
            value: t,
            onChange: e => n(e.target.value),
            children: ki.map(e => (0, y.jsx)(`option`, {
                value: e.id,
                style: {
                    fontFamily: e.id
                },
                children: e.label
            }, e.id))
        })
    })
}
var nu = 80;

function ru() {
    let {
        dict: e,
        t
    } = Vi(), n = H(e => e.title), r = H(e => e.setTitle), i = H(e => e.toggleHighlightWord), a = n.text.split(/\s+/).filter(Boolean), o = 0, s = n.text.split(`
`).map(e => e.split(/\s+/).filter(Boolean).map(e => ({
        text: e,
        idx: o++
    })));
    return (0, y.jsxs)(`div`, {
        className: `panel`,
        children: [(0, y.jsx)(`h2`, {
            className: `panel__title`,
            children: e.title.heading
        }), (0, y.jsx)(Ql, {
            label: e.title.textLabel,
            right: (0, y.jsx)(`span`, {
                children: t(e.title.charCount, {
                    n: n.text.length
                })
            }),
            children: (0, y.jsx)(`textarea`, {
                className: `textarea`,
                maxLength: nu,
                value: n.text,
                placeholder: e.title.textPlaceholder,
                onChange: e => r({
                    text: e.target.value
                }),
                "data-testid": `title-input`
            })
        }), a.length > 0 && (0, y.jsx)(Ql, {
            label: e.title.highlightHint,
            children: (0, y.jsx)(`div`, {
                className: `words`,
                children: a.map((e, t) => (0, y.jsx)(`button`, {
                    type: `button`,
                    className: `word-token${n.highlightWords.includes(t)?` word-token--on`:``}`,
                    onClick: () => i(t),
                    "data-testid": `word-token`,
                    children: e
                }, t))
            })
        }), (0, y.jsx)(eu, {
            label: e.title.highlightColor,
            value: n.highlightColor,
            onChange: e => r({
                highlightColor: e
            })
        }), (0, y.jsx)(tu, {
            label: e.title.font,
            value: n.font,
            onChange: e => r({
                font: e
            })
        }), (0, y.jsx)(`div`, {
            className: `field`,
            children: (0, y.jsx)(`div`, {
                className: `title-preview`,
                style: {
                    fontFamily: `"${n.font}", sans-serif`,
                    fontSize: Math.min(n.sizePx, 44),
                    color: n.color,
                    WebkitTextStroke: n.strokeWidth ? `${Math.min(n.strokeWidth,6)/2}px ${n.strokeColor}` : void 0
                },
                children: a.length === 0 ? (0, y.jsx)(`span`, {
                    children: e.title.textPlaceholder
                }) : s.map((e, t) => (0, y.jsxs)(`div`, {
                    children: [e.map(e => (0, y.jsxs)(`span`, {
                        style: {
                            color: n.highlightWords.includes(e.idx) ? n.highlightColor : void 0
                        },
                        children: [e.text, ` `]
                    }, e.idx)), e.length === 0 ? `\xA0` : null]
                }, t))
            })
        }), (0, y.jsx)($l, {
            label: e.title.size,
            value: n.sizePx,
            min: 40,
            max: 200,
            suffix: `px`,
            onChange: e => r({
                sizePx: e
            })
        }), (0, y.jsx)($l, {
            label: e.title.stroke,
            value: n.strokeWidth,
            min: 0,
            max: 30,
            suffix: `px`,
            onChange: e => r({
                strokeWidth: e
            })
        }), (0, y.jsxs)(`div`, {
            className: `row`,
            children: [(0, y.jsx)(eu, {
                label: e.title.strokeColor,
                value: n.strokeColor,
                onChange: e => r({
                    strokeColor: e
                })
            }), (0, y.jsx)(eu, {
                label: e.title.color,
                value: n.color,
                onChange: e => r({
                    color: e
                })
            })]
        })]
    })
}

function iu() {
    let {
        dict: e
    } = Vi(), t = H(e => e.list), n = H(e => e.setList);
    return (0, y.jsxs)(`div`, {
        className: `panel`,
        children: [(0, y.jsx)(`h2`, {
            className: `panel__title`,
            children: e.list.heading
        }), (0, y.jsx)(tu, {
            label: e.title.font,
            value: t.font,
            onChange: e => n({
                font: e
            })
        }), (0, y.jsx)($l, {
            label: e.list.size,
            value: t.sizePx,
            min: 20,
            max: 90,
            suffix: `px`,
            onChange: e => n({
                sizePx: e
            })
        }), (0, y.jsx)($l, {
            label: e.list.position,
            value: t.topPct,
            min: 2,
            max: 80,
            suffix: `%`,
            onChange: e => n({
                topPct: e
            })
        }), (0, y.jsx)($l, {
            label: e.list.spacing,
            value: t.lineGap,
            min: 0,
            max: 60,
            suffix: `px`,
            onChange: e => n({
                lineGap: e
            })
        }), (0, y.jsxs)(`div`, {
            className: `row`,
            children: [(0, y.jsx)(eu, {
                label: e.list.color,
                value: t.color,
                onChange: e => n({
                    color: e
                })
            }), (0, y.jsx)(eu, {
                label: e.list.activeColor,
                value: t.activeColor,
                onChange: e => n({
                    activeColor: e
                })
            })]
        }), (0, y.jsx)(`div`, {
            className: `field`,
            children: (0, y.jsxs)(`div`, {
                className: `field__label`,
                children: [(0, y.jsx)(`span`, {
                    children: e.list.rainbow
                }), (0, y.jsx)(`button`, {
                    type: `button`,
                    className: `toggle${t.rainbowNumbers?` toggle--on`:``}`,
                    role: `switch`,
                    "aria-checked": t.rainbowNumbers,
                    onClick: () => n({
                        rainbowNumbers: !t.rainbowNumbers
                    }),
                    "data-testid": `rainbow-toggle`,
                    children: (0, y.jsx)(`span`, {
                        className: `toggle__knob`
                    })
                })]
            })
        }), !t.rainbowNumbers && (0, y.jsx)(eu, {
            label: e.list.numberColor,
            value: t.numberColor,
            onChange: e => n({
                numberColor: e
            })
        })]
    })
}

function au() {
    let {
        dict: e
    } = Vi(), t = H(e => e.layout), n = H(e => e.setLayout);
    return (0, y.jsxs)(`div`, {
        className: `panel`,
        children: [(0, y.jsx)(`h2`, {
            className: `panel__title`,
            children: e.layout.heading
        }), (0, y.jsx)($l, {
            label: e.layout.videoHeight,
            value: t.videoHeightPct,
            min: 20,
            max: 100,
            suffix: `%`,
            onChange: e => n({
                videoHeightPct: e
            })
        }), (0, y.jsx)($l, {
            label: e.layout.videoPosition,
            value: t.videoPosYPct,
            min: 0,
            max: 100,
            suffix: `%`,
            onChange: e => n({
                videoPosYPct: e
            })
        }), (0, y.jsx)(eu, {
            label: e.layout.background,
            value: t.backgroundColor,
            onChange: e => n({
                backgroundColor: e
            })
        }), (0, y.jsxs)(`div`, {
            className: `field`,
            children: [(0, y.jsx)(`div`, {
                className: `field__label`,
                children: (0, y.jsx)(`span`, {
                    children: e.layout.watermark
                })
            }), (0, y.jsx)(`input`, {
                className: `input`,
                value: t.watermarkText,
                placeholder: e.layout.watermarkPlaceholder,
                maxLength: 40,
                onChange: e => n({
                    watermarkText: e.target.value
                }),
                "data-testid": `watermark-input`
            })]
        }), t.watermarkText.trim() && (0, y.jsxs)(`div`, {
            className: `row`,
            children: [(0, y.jsx)(tu, {
                label: e.title.font,
                value: t.watermarkFont,
                onChange: e => n({
                    watermarkFont: e
                })
            }), (0, y.jsxs)(`div`, {
                className: `field`,
                style: {
                    marginBottom: 0
                },
                children: [(0, y.jsx)(`div`, {
                    className: `field__label`,
                    children: (0, y.jsx)(`span`, {
                        children: e.layout.watermarkAlign
                    })
                }), (0, y.jsx)(`div`, {
                    className: `segmented`,
                    role: `group`,
                    "aria-label": e.layout.watermarkAlign,
                    children: [`left`, `center`, `right`].map(e => (0, y.jsx)(`button`, {
                        type: `button`,
                        className: `segmented__btn${t.watermarkAlign===e?` segmented__btn--on`:``}`,
                        "aria-label": e,
                        "aria-pressed": t.watermarkAlign === e,
                        onClick: () => n({
                            watermarkAlign: e
                        }),
                        "data-testid": `wm-align-${e}`,
                        children: (0, y.jsx)(xo, {
                            dir: e
                        })
                    }, e))
                })]
            })]
        })]
    })
}

function ou(e, t = 1080) {
    return new Promise((n, r) => {
        let i = new Image;
        i.onload = () => {
            let e = Math.min(1, t / Math.max(1, i.naturalWidth)),
                a = document.createElement(`canvas`);
            a.width = Math.max(1, Math.round(i.naturalWidth * e)), a.height = Math.max(1, Math.round(i.naturalHeight * e));
            let o = a.getContext(`2d`);
            if (!o) return r(Error(`no ctx`));
            o.drawImage(i, 0, 0, a.width, a.height), n(a.toDataURL(`image/jpeg`, .85)), URL.revokeObjectURL(i.src)
        }, i.onerror = () => r(Error(`bad image`)), i.src = URL.createObjectURL(e)
    })
}

function su() {
    let {
        dict: e
    } = Vi(), t = H(e => e.cover), n = H(e => e.setCover), r = (0, b.useRef)(null);
    return (0, y.jsxs)(`div`, {
        className: `panel`,
        children: [(0, y.jsx)(`h2`, {
            className: `panel__title`,
            children: e.cover.heading
        }), t.image ? (0, y.jsxs)(`div`, {
            className: `cover__row`,
            children: [(0, y.jsx)(`img`, {
                className: `cover__thumb`,
                src: t.image,
                alt: e.cover.heading
            }), (0, y.jsx)(`button`, {
                className: `btn btn--ghost btn--sm`,
                onClick: () => n({
                    image: ``
                }),
                "data-testid": `cover-remove`,
                children: e.cover.remove
            })]
        }) : (0, y.jsxs)(y.Fragment, {
            children: [(0, y.jsx)(`button`, {
                className: `btn btn--block`,
                onClick: () => r.current ? .click(),
                "data-testid": `cover-add`,
                children: e.cover.add
            }), (0, y.jsx)(`p`, {
                className: `note`,
                children: e.cover.hint
            })]
        }), (0, y.jsx)(`input`, {
            ref: r,
            type: `file`,
            accept: `image/*`,
            hidden: !0,
            "data-testid": `cover-input`,
            onChange: async e => {
                let t = e.target.files ? .[0];
                t && n({
                    image: await ou(t)
                }), e.target.value = ``
            }
        }), t.image && (0, y.jsxs)(y.Fragment, {
            children: [(0, y.jsxs)(`div`, {
                className: `field`,
                style: {
                    marginTop: 14
                },
                children: [(0, y.jsx)(`div`, {
                    className: `field__label`,
                    children: (0, y.jsx)(`span`, {
                        children: e.cover.position
                    })
                }), (0, y.jsx)(`div`, {
                    className: `segmented`,
                    role: `group`,
                    "aria-label": e.cover.position,
                    children: [`start`, `end`].map(r => (0, y.jsx)(`button`, {
                        type: `button`,
                        className: `segmented__btn segmented__btn--wide${t.position===r?` segmented__btn--on`:``}`,
                        "aria-pressed": t.position === r,
                        onClick: () => n({
                            position: r
                        }),
                        "data-testid": `cover-pos-${r}`,
                        children: r === `start` ? e.cover.start : e.cover.end
                    }, r))
                })]
            }), (0, y.jsx)($l, {
                label: e.cover.duration,
                value: t.durationSec,
                min: .1,
                max: 3,
                step: .1,
                suffix: `s`,
                onChange: e => n({
                    durationSec: e
                })
            })]
        })]
    })
}
var cu = 1080;

function lu(e, t) {
    return `${t}px "${e}", system-ui, sans-serif`
}
var uu = [`#ff5c6c`, `#ffd400`, `#3ddc84`, `#4cc9f0`, `#ff8f3f`, `#c084fc`, `#ff7ab6`, `#7dd3fc`, `#a3e635`, `#38bdf8`];

function du(e) {
    let t = e.trim().replace(`#`, ``);
    if (t.length === 3 && (t = t.split(``).map(e => e + e).join(``)), t.length !== 6) return null;
    let n = parseInt(t, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255]
}

function fu(e, t) {
    let n = du(e),
        r = du(t);
    return !n || !r ? 1 / 0 : (n[0] - r[0]) ** 2 + (n[1] - r[1]) ** 2 + (n[2] - r[2]) ** 2
}

function pu(e, t) {
    let n = uu.filter(e => t.every(t => fu(e, t) > 3600)),
        r = n.length ? n : uu;
    return r[e % r.length]
}

function mu(e, t, n, r, i, a, o, s) {
    if (n <= 0 || r <= 0) return;
    let c = Math.max(o / n, s / r),
        l = n * c,
        u = r * c,
        d = i + (o - l) / 2,
        f = a + (s - u) / 2;
    e.save(), e.beginPath(), e.rect(i, a, o, s), e.clip(), e.drawImage(t, d, f, l, u), e.restore()
}

function hu(e, t) {
    let {
        ctx: n,
        width: r
    } = e, i = e.project.title;
    if (!i.text.trim()) return;
    let a = i.sizePx * t,
        o = i.strokeWidth * t,
        s = r - 60 * t * 2,
        c = a * 1.08;
    n.font = lu(i.font, a), n.textBaseline = `top`, n.lineJoin = `round`;
    let l = n.measureText(` `).width,
        u = [],
        d = 0;
    for (let e of i.text.split(`
`)) {
        let t = e.split(/\s+/).filter(Boolean);
        if (t.length === 0) {
            u.push([]);
            continue
        }
        let r = [],
            i = 0;
        for (let e of t) {
            let t = n.measureText(e).width,
                a = r.length ? l + t : t;
            i + a > s && r.length && (u.push(r), r = [], i = 0), r.push({
                text: e,
                idx: d
            }), i += r.length === 1 ? t : l + t, d++
        }
        r.length && u.push(r)
    }
    let f = new Set(i.highlightWords),
        p = 70 * t;
    for (let e of u) {
        let t = (r - e.reduce((e, t, r) => e + (r ? l : 0) + n.measureText(t.text).width, 0)) / 2;
        for (let r of e) {
            let e = n.measureText(r.text).width;
            o > 0 && (n.lineWidth = o, n.strokeStyle = i.strokeColor, n.strokeText(r.text, t, p)), n.fillStyle = f.has(r.idx) ? i.highlightColor : i.color, n.fillText(r.text, t, p), t += e + l
        }
        p += c
    }
}

function gu(e, t) {
    let {
        ctx: n,
        height: r
    } = e, i = e.project.list, a = e.project.clips;
    if (!a.length) return;
    let o = e.activeIndex,
        s = new Set(o >= 0 ? a.slice(0, o + 1).map(e => e.id) : []),
        c = o >= 0 ? a[o] ? .id : void 0,
        l = [...a].sort((e, t) => e.rank - t.rank),
        u = i.sizePx * t,
        d = 60 * t,
        f = u * 1.25 + i.lineGap * t;
    n.font = lu(i.font, u), n.textBaseline = `top`, n.lineJoin = `round`, n.textAlign = `left`;
    let p = r * (i.topPct / 100);
    for (let e of l) {
        let r = s.has(e.id),
            a = e.id === c,
            o = `${e.rank}.`;
        if (n.lineWidth = 6 * t, n.strokeStyle = `rgba(0,0,0,0.55)`, n.strokeText(o, d, p), n.fillStyle = r ? a ? i.activeColor : i.rainbowNumbers ? pu(e.rank - 1, [i.color, i.activeColor]) : i.numberColor : `rgba(255,255,255,0.32)`, n.fillText(o, d, p), r && e.caption) {
            let t = ` ${e.caption}`,
                r = n.measureText(o).width;
            n.strokeText(t, d + r, p), n.fillStyle = a ? i.activeColor : i.color, n.fillText(t, d + r, p)
        }
        p += f
    }
}

function _u(e, t) {
    let {
        watermarkText: n,
        watermarkAlign: r,
        watermarkFont: i
    } = e.project.layout, a = n.trim();
    if (!a) return;
    let {
        ctx: o,
        width: s,
        height: c
    } = e, l = 40 * t, u = 28 * t;
    o.font = lu(i || `Rubik`, l), o.textBaseline = `bottom`, o.globalAlpha = .72, o.fillStyle = `#ffffff`, o.strokeStyle = `rgba(0,0,0,0.5)`, o.lineWidth = 5 * t;
    let d = r ? ? `right`;
    o.textAlign = d;
    let f = d === `left` ? u : d === `center` ? s / 2 : s - u,
        p = c - u;
    o.strokeText(a, f, p), o.fillText(a, f, p), o.globalAlpha = 1, o.textAlign = `left`
}

function vu(e) {
    let {
        ctx: t,
        width: n,
        height: r,
        project: i
    } = e, a = n / cu;
    t.imageSmoothingEnabled = !0, t.imageSmoothingQuality = `high`, t.fillStyle = i.layout.backgroundColor, t.fillRect(0, 0, n, r);
    let o = r * (i.layout.videoHeightPct / 100),
        s = (r - o) * (i.layout.videoPosYPct / 100);
    e.source && e.sourceW > 0 && mu(t, e.source, e.sourceW, e.sourceH, 0, s, n, o), hu(e, a), gu(e, a), _u(e, a)
}

function yu(e, t, n, r, i, a, o) {
    e.imageSmoothingEnabled = !0, e.imageSmoothingQuality = `high`, e.fillStyle = r.layout.backgroundColor, e.fillRect(0, 0, t, n), i && a > 0 && mu(e, i, a, o, 0, 0, t, n), _u({
        ctx: e,
        width: t,
        height: n,
        project: r,
        source: null,
        sourceW: 0,
        sourceH: 0,
        activeIndex: -1
    }, t / cu)
}
var {
    width: bu,
    height: xu
} = Oi.hd;

function Su() {
    let {
        dict: e
    } = Vi(), t = H(oo), n = t.clips, r = (0, b.useRef)(null), i = (0, b.useRef)(null), a = (0, b.useRef)(new Map), o = (0, b.useRef)(null), s = (0, b.useRef)(void 0), c = (0, b.useRef)(0), l = (0, b.useRef)(null), [u, d] = (0, b.useState)(!1), [f, p] = (0, b.useState)(0), [m, h] = (0, b.useState)(!0), g = [], _ = 0;
    for (let e of n) g.push(_), _ += e.duration;
    let v = _ || 1,
        x = (0, b.useRef)([]);
    x.current = g;
    let S = (0, b.useRef)(1);
    S.current = v;
    let C = e => {
            if (l.current) {
                let t = Math.max(0, Math.min(100, e / S.current * 100));
                l.current.style.width = `${t}%`
            }
        },
        w = (0, b.useRef)(t);
    w.current = t;
    let T = (0, b.useRef)(f);
    T.current = Math.min(f, Math.max(0, n.length - 1));
    let E = (e, t, n, i) => {
            let a = r.current ? .getContext(`2d`, {
                alpha: !1
            });
            a && vu({
                ctx: a,
                width: bu,
                height: xu,
                project: w.current,
                source: e,
                sourceW: t,
                sourceH: n,
                activeIndex: i
            })
        },
        D = () => {
            let e = w.current.cover.image;
            if (!e) return null;
            if (o.current ? .src !== e) {
                let t = new Image;
                t.src = e, o.current = {
                    src: e,
                    img: t
                }
            }
            return o.current.img
        },
        O = () => {
            let e = r.current ? .getContext(`2d`, {
                    alpha: !1
                }),
                t = D();
            if (!e) return;
            let n = () => yu(e, bu, xu, w.current, t, t ? .naturalWidth ? ? 0, t ? .naturalHeight ? ? 0);
            t && !t.complete && (t.onload = n), n()
        },
        k = () => {
            let e = T.current;
            if (C(x.current[e] ? ? 0), e === 0 && w.current.cover.image && w.current.cover.position === `start`) {
                O();
                return
            }
            let t = n[e];
            if (!t) {
                E(null, 0, 0, -1);
                return
            }
            let r = a.current,
                i = r.get(t.id);
            i || (i = new Image, i.src = t.thumbnail, r.set(t.id, i)), i.complete && i.naturalWidth ? E(i, i.naturalWidth, i.naturalHeight, e) : (i.onload = () => E(i, i.naturalWidth, i.naturalHeight, e), E(null, 0, 0, e))
        };
    (0, b.useEffect)(() => {
        Mi().then(() => {
            u || k()
        }), u || k()
    }, [t, u]);
    let A = () => {
            cancelAnimationFrame(c.current), clearTimeout(s.current);
            let e = i.current;
            e && (e.pause(), e.removeAttribute(`src`), e.load()), d(!1)
        },
        ee = e => {
            O(), s.current = setTimeout(e, w.current.cover.durationSec * 1e3)
        },
        te = () => {
            d(!1), p(0), T.current = 0, k()
        },
        j = async (e, t = 0) => {
            let r = i.current,
                a = n[e];
            if (!r || !a) {
                A(), p(0);
                return
            }
            p(e), T.current = e, r.src = a.url, r.currentTime = t, r.muted = m;
            try {
                await r.play()
            } catch {
                A();
                return
            }
            let o = () => {
                E(r, r.videoWidth, r.videoHeight, e), C((x.current[e] ? ? 0) + r.currentTime), c.current = requestAnimationFrame(o)
            };
            o(), r.onended = () => {
                if (cancelAnimationFrame(c.current), e + 1 < n.length) j(e + 1);
                else {
                    let e = w.current.cover;
                    e.image && e.position === `end` ? ee(te) : te()
                }
            }
        },
        M = () => {
            if (u) A(), k();
            else if (n.length) {
                d(!0);
                let e = w.current.cover;
                e.image && e.position === `start` ? ee(() => void j(0)) : j(0)
            }
        },
        ne = e => {
            if (!n.length) return;
            let t = Math.min(Math.max(T.current + e, 0), n.length - 1);
            u ? (cancelAnimationFrame(c.current), j(t)) : (p(t), T.current = t, k())
        },
        re = () => {
            h(e => {
                let t = !e;
                return i.current && (i.current.muted = t), t
            })
        },
        N = e => {
            if (!n.length) return;
            let t = Math.max(0, Math.min(1, e)) * S.current,
                r = 0;
            for (let e = 0; e < n.length; e++) x.current[e] <= t && (r = e);
            let i = Math.max(0, t - (x.current[r] ? ? 0));
            cancelAnimationFrame(c.current), clearTimeout(s.current), d(!0), j(r, i)
        };
    (0, b.useEffect)(() => () => {
        cancelAnimationFrame(c.current), clearTimeout(s.current)
    }, []);
    let P = !n.length,
        ie = n.reduce((e, t) => e + t.duration, 0),
        ae = `${Math.floor(ie/60)}:${String(Math.round(ie%60)).padStart(2,`0`)}`;
    return (0, y.jsxs)(`div`, {
        className: `panel`,
        children: [(0, y.jsx)(`h2`, {
            className: `panel__title`,
            children: e.preview.heading
        }), (0, y.jsx)(`div`, {
            className: `preview__stage`,
            children: (0, y.jsx)(`canvas`, {
                ref: r,
                className: `preview__canvas`,
                width: bu,
                height: xu,
                "data-testid": `preview-canvas`
            })
        }), (0, y.jsx)(`video`, {
            ref: i,
            muted: !0,
            playsInline: !0,
            hidden: !0
        }), (0, y.jsxs)(`div`, {
            className: `preview__track`,
            "data-testid": `preview-progress`,
            children: [(0, y.jsx)(`div`, {
                className: `preview__fill`,
                ref: l
            }), n.map((e, t) => {
                let n = g[t] / v * 100,
                    r = e.duration / v * 100;
                return (0, y.jsx)(`button`, {
                    className: `preview__seg`,
                    style: {
                        left: `${n}%`,
                        width: `${r}%`
                    },
                    title: `#${e.rank}${e.caption?` · ${e.caption}`:``}`,
                    "aria-label": `Play clip ${t+1}`,
                    onClick: n => {
                        let r = n.currentTarget.getBoundingClientRect(),
                            i = (n.clientX - r.left) / r.width;
                        N((g[t] + e.duration * i) / v)
                    },
                    "data-testid": `seg-${t}`
                }, e.id)
            })]
        }), (0, y.jsxs)(`div`, {
            className: `preview__controls`,
            children: [(0, y.jsx)(`button`, {
                className: `ctrl`,
                onClick: () => ne(-1),
                disabled: P,
                "aria-label": `Previous clip`,
                children: (0, y.jsx)(mo, {})
            }), (0, y.jsx)(`button`, {
                className: `ctrl ctrl--play`,
                onClick: M,
                disabled: P,
                "data-testid": `play-toggle`,
                "aria-label": u ? e.preview.pause : e.preview.play,
                children: u ? (0, y.jsx)(po, {}) : (0, y.jsx)(fo, {})
            }), (0, y.jsx)(`button`, {
                className: `ctrl`,
                onClick: () => ne(1),
                disabled: P,
                "aria-label": `Next clip`,
                children: (0, y.jsx)(ho, {})
            }), (0, y.jsx)(`button`, {
                className: `ctrl${m?``:` ctrl--on`}`,
                onClick: re,
                disabled: P,
                "aria-label": m ? `Unmute` : `Mute`,
                children: m ? (0, y.jsx)(_o, {}) : (0, y.jsx)(go, {})
            }), !P && (0, y.jsxs)(`span`, {
                className: `preview__total`,
                "data-testid": `total-duration`,
                children: [ae, ` `, e.header.totalSuffix]
            })]
        }), P && (0, y.jsx)(`p`, {
            className: `note`,
            style: {
                textAlign: `center`
            },
            children: e.preview.empty
        })]
    })
}
var Cu = (e, t, n) => {
        if (!t.has(e)) throw TypeError(`Cannot ` + n)
    },
    K = (e, t, n) => (Cu(e, t, `read from private field`), n ? n.call(e) : t.get(e)),
    q = (e, t, n) => {
        if (t.has(e)) throw TypeError(`Cannot add the same private member more than once`);
        t instanceof WeakSet ? t.add(e) : t.set(e, n)
    },
    wu = (e, t, n, r) => (Cu(e, t, `write to private field`), r ? r.call(e, n) : t.set(e, n), n),
    Tu = (e, t, n, r) => ({
        set _(r) {
            wu(e, t, r, n)
        },
        get _() {
            return K(e, t, r)
        }
    }),
    J = (e, t, n) => (Cu(e, t, `access private method`), n),
    Y = new Uint8Array(8),
    Eu = new DataView(Y.buffer),
    Du = e => [(e % 256 + 256) % 256],
    X = e => (Eu.setUint16(0, e, !1), [Y[0], Y[1]]),
    Ou = e => (Eu.setInt16(0, e, !1), [Y[0], Y[1]]),
    ku = e => (Eu.setUint32(0, e, !1), [Y[1], Y[2], Y[3]]),
    Z = e => (Eu.setUint32(0, e, !1), [Y[0], Y[1], Y[2], Y[3]]),
    Au = e => (Eu.setInt32(0, e, !1), [Y[0], Y[1], Y[2], Y[3]]),
    ju = e => (Eu.setUint32(0, Math.floor(e / 2 ** 32), !1), Eu.setUint32(4, e, !1), [Y[0], Y[1], Y[2], Y[3], Y[4], Y[5], Y[6], Y[7]]),
    Mu = e => (Eu.setInt16(0, 2 ** 8 * e, !1), [Y[0], Y[1]]),
    Nu = e => (Eu.setInt32(0, 2 ** 16 * e, !1), [Y[0], Y[1], Y[2], Y[3]]),
    Pu = e => (Eu.setInt32(0, 2 ** 30 * e, !1), [Y[0], Y[1], Y[2], Y[3]]),
    Fu = (e, t = !1) => {
        let n = Array(e.length).fill(null).map((t, n) => e.charCodeAt(n));
        return t && n.push(0), n
    },
    Iu = e => e && e[e.length - 1],
    Lu = e => {
        let t;
        for (let n of e)(!t || n.presentationTimestamp > t.presentationTimestamp) && (t = n);
        return t
    },
    Ru = (e, t, n = !0) => {
        let r = e * t;
        return n ? Math.round(r) : r
    },
    zu = e => {
        let t = Math.PI / 180 * e,
            n = Math.cos(t),
            r = Math.sin(t);
        return [n, r, 0, -r, n, 0, 0, 0, 1]
    },
    Bu = zu(0),
    Vu = e => [Nu(e[0]), Nu(e[1]), Pu(e[2]), Nu(e[3]), Nu(e[4]), Pu(e[5]), Nu(e[6]), Nu(e[7]), Pu(e[8])],
    Hu = e => !e || typeof e != `object` ? e : Array.isArray(e) ? e.map(Hu) : Object.fromEntries(Object.entries(e).map(([e, t]) => [e, Hu(t)])),
    Uu = e => e >= 0 && e < 2 ** 32,
    Wu = (e, t, n) => ({
        type: e,
        contents: t && new Uint8Array(t.flat(10)),
        children: n
    }),
    Gu = (e, t, n, r, i) => Wu(e, [Du(t), ku(n), r ? ? []], i),
    Ku = e => e.fragmented ? Wu(`ftyp`, [Fu(`iso5`), Z(512), Fu(`iso5`), Fu(`iso6`), Fu(`mp41`)]) : Wu(`ftyp`, [Fu(`isom`), Z(512), Fu(`isom`), e.holdsAvc ? Fu(`avc1`) : [], Fu(`mp41`)]),
    qu = e => ({
        type: `mdat`,
        largeSize: e
    }),
    Ju = e => ({
        type: `free`,
        size: e
    }),
    Yu = (e, t, n = !1) => Wu(`moov`, null, [Xu(t, e), ...e.map(e => Zu(e, t)), n ? Od(e) : null]),
    Xu = (e, t) => {
        let n = Ru(Math.max(0, ...t.filter(e => e.samples.length > 0).map(e => {
                let t = Lu(e.samples);
                return t.presentationTimestamp + t.duration
            })), Sf),
            r = Math.max(...t.map(e => e.id)) + 1,
            i = !Uu(e) || !Uu(n),
            a = i ? ju : Z;
        return Gu(`mvhd`, +i, 0, [a(e), a(e), Z(Sf), a(n), Nu(1), Mu(1), Array(10).fill(0), Vu(Bu), Array(24).fill(0), Z(r)])
    },
    Zu = (e, t) => Wu(`trak`, null, [Qu(e, t), $u(e, t)]),
    Qu = (e, t) => {
        let n = Lu(e.samples),
            r = Ru(n ? n.presentationTimestamp + n.duration : 0, Sf),
            i = !Uu(t) || !Uu(r),
            a = i ? ju : Z,
            o;
        return o = e.info.type === `video` ? typeof e.info.rotation == `number` ? zu(e.info.rotation) : e.info.rotation : Bu, Gu(`tkhd`, +i, 3, [a(t), a(t), Z(e.id), Z(0), a(r), Array(8).fill(0), X(0), X(0), Mu(+(e.info.type === `audio`)), X(0), Vu(o), Nu(e.info.type === `video` ? e.info.width : 0), Nu(e.info.type === `video` ? e.info.height : 0)])
    },
    $u = (e, t) => Wu(`mdia`, null, [ed(e, t), td(e.info.type === `video` ? `vide` : `soun`), nd(e)]),
    ed = (e, t) => {
        let n = Lu(e.samples),
            r = Ru(n ? n.presentationTimestamp + n.duration : 0, e.timescale),
            i = !Uu(t) || !Uu(r),
            a = i ? ju : Z;
        return Gu(`mdhd`, +i, 0, [a(t), a(t), Z(e.timescale), a(r), X(21956), X(0)])
    },
    td = e => Gu(`hdlr`, 0, 0, [Fu(`mhlr`), Fu(e), Z(0), Z(0), Z(0), Fu(`mp4-muxer-hdlr`, !0)]),
    nd = e => Wu(`minf`, null, [e.info.type === `video` ? rd() : id(), ad(), cd(e)]),
    rd = () => Gu(`vmhd`, 0, 1, [X(0), X(0), X(0), X(0)]),
    id = () => Gu(`smhd`, 0, 0, [X(0), X(0)]),
    ad = () => Wu(`dinf`, null, [od()]),
    od = () => Gu(`dref`, 0, 0, [Z(1)], [sd()]),
    sd = () => Gu(`url `, 0, 1),
    cd = e => {
        let t = e.compositionTimeOffsetTable.length > 1 || e.compositionTimeOffsetTable.some(e => e.sampleCompositionTimeOffset !== 0);
        return Wu(`stbl`, null, [ld(e), Sd(e), Cd(e), wd(e), Td(e), Ed(e), t ? Dd(e) : null])
    },
    ld = e => Gu(`stsd`, 0, 0, [Z(1)], [e.info.type === `video` ? ud(Bd[e.info.codec], e) : yd(Hd[e.info.codec], e)]),
    ud = (e, t) => Wu(e, [
        [, , , , , , ].fill(0), X(1), X(0), X(0), Array(12).fill(0), X(t.info.width), X(t.info.height), Z(4718592), Z(4718592), Z(0), X(1), Array(32).fill(0), X(24), Ou(65535)
    ], [Vd[t.info.codec](t), t.info.decoderConfig.colorSpace ? md(t) : null]),
    dd = {
        bt709: 1,
        bt470bg: 5,
        smpte170m: 6
    },
    fd = {
        bt709: 1,
        smpte170m: 6,
        "iec61966-2-1": 13
    },
    pd = {
        rgb: 0,
        bt709: 1,
        bt470bg: 5,
        smpte170m: 6
    },
    md = e => Wu(`colr`, [Fu(`nclx`), X(dd[e.info.decoderConfig.colorSpace.primaries]), X(fd[e.info.decoderConfig.colorSpace.transfer]), X(pd[e.info.decoderConfig.colorSpace.matrix]), Du(!!e.info.decoderConfig.colorSpace.fullRange << 7)]),
    hd = e => e.info.decoderConfig && Wu(`avcC`, [...new Uint8Array(e.info.decoderConfig.description)]),
    gd = e => e.info.decoderConfig && Wu(`hvcC`, [...new Uint8Array(e.info.decoderConfig.description)]),
    _d = e => {
        if (!e.info.decoderConfig) return null;
        let t = e.info.decoderConfig;
        if (!t.colorSpace) throw Error(`'colorSpace' is required in the decoder config for VP9.`);
        let n = t.codec.split(`.`),
            r = Number(n[1]),
            i = Number(n[2]),
            a = (Number(n[3]) << 4) + 0 + Number(t.colorSpace.fullRange);
        return Gu(`vpcC`, 1, 0, [Du(r), Du(i), Du(a), Du(2), Du(2), Du(2), X(0)])
    },
    vd = () => Wu(`av1C`, [129, 0, 0, 0]),
    yd = (e, t) => Wu(e, [
        [, , , , , , ].fill(0), X(1), X(0), X(0), Z(0), X(t.info.numberOfChannels), X(16), X(0), X(0), Nu(t.info.sampleRate)
    ], [Ud[t.info.codec](t)]),
    bd = e => {
        let t = new Uint8Array(e.info.decoderConfig.description);
        return Gu(`esds`, 0, 0, [Z(58753152), Du(32 + t.byteLength), X(1), Du(0), Z(75530368), Du(18 + t.byteLength), Du(64), Du(21), ku(0), Z(130071), Z(130071), Z(92307584), Du(t.byteLength), ...t, Z(109084800), Du(1), Du(2)])
    },
    xd = e => {
        let t = 3840,
            n = 0,
            r = e.info.decoderConfig ? .description;
        if (r) {
            if (r.byteLength < 18) throw TypeError(`Invalid decoder description provided for Opus; must be at least 18 bytes long.`);
            let e = ArrayBuffer.isView(r) ? new DataView(r.buffer, r.byteOffset, r.byteLength) : new DataView(r);
            t = e.getUint16(10, !0), n = e.getInt16(14, !0)
        }
        return Wu(`dOps`, [Du(0), Du(e.info.numberOfChannels), X(t), Z(e.info.sampleRate), Mu(n), Du(0)])
    },
    Sd = e => Gu(`stts`, 0, 0, [Z(e.timeToSampleTable.length), e.timeToSampleTable.map(e => [Z(e.sampleCount), Z(e.sampleDelta)])]),
    Cd = e => {
        if (e.samples.every(e => e.type === `key`)) return null;
        let t = [...e.samples.entries()].filter(([, e]) => e.type === `key`);
        return Gu(`stss`, 0, 0, [Z(t.length), t.map(([e]) => Z(e + 1))])
    },
    wd = e => Gu(`stsc`, 0, 0, [Z(e.compactlyCodedChunkTable.length), e.compactlyCodedChunkTable.map(e => [Z(e.firstChunk), Z(e.samplesPerChunk), Z(1)])]),
    Td = e => Gu(`stsz`, 0, 0, [Z(0), Z(e.samples.length), e.samples.map(e => Z(e.size))]),
    Ed = e => e.finalizedChunks.length > 0 && Iu(e.finalizedChunks).offset >= 2 ** 32 ? Gu(`co64`, 0, 0, [Z(e.finalizedChunks.length), e.finalizedChunks.map(e => ju(e.offset))]) : Gu(`stco`, 0, 0, [Z(e.finalizedChunks.length), e.finalizedChunks.map(e => Z(e.offset))]),
    Dd = e => Gu(`ctts`, 0, 0, [Z(e.compositionTimeOffsetTable.length), e.compositionTimeOffsetTable.map(e => [Z(e.sampleCount), Z(e.sampleCompositionTimeOffset)])]),
    Od = e => Wu(`mvex`, null, e.map(kd)),
    kd = e => Gu(`trex`, 0, 0, [Z(e.id), Z(1), Z(0), Z(0), Z(0)]),
    Ad = (e, t) => Wu(`moof`, null, [jd(e), ...t.map(Nd)]),
    jd = e => Gu(`mfhd`, 0, 0, [Z(e)]),
    Md = e => {
        let t = 0,
            n = 0,
            r = e.type === `delta`;
        return n |= +r, r ? t |= 1 : t |= 2, t << 24 | n << 16 | 0
    },
    Nd = e => Wu(`traf`, null, [Pd(e), Fd(e), Id(e)]),
    Pd = e => {
        let t = 0;
        t |= 8, t |= 16, t |= 32, t |= 131072;
        let n = e.currentChunk.samples[1] ? ? e.currentChunk.samples[0],
            r = {
                duration: n.timescaleUnitsToNextSample,
                size: n.size,
                flags: Md(n)
            };
        return Gu(`tfhd`, 0, t, [Z(e.id), Z(r.duration), Z(r.size), Z(r.flags)])
    },
    Fd = e => Gu(`tfdt`, 1, 0, [ju(Ru(e.currentChunk.startTimestamp, e.timescale))]),
    Id = e => {
        let t = e.currentChunk.samples.map(e => e.timescaleUnitsToNextSample),
            n = e.currentChunk.samples.map(e => e.size),
            r = e.currentChunk.samples.map(Md),
            i = e.currentChunk.samples.map(t => Ru(t.presentationTimestamp - t.decodeTimestamp, e.timescale)),
            a = new Set(t),
            o = new Set(n),
            s = new Set(r),
            c = new Set(i),
            l = s.size === 2 && r[0] !== r[1],
            u = a.size > 1,
            d = o.size > 1,
            f = !l && s.size > 1,
            p = c.size > 1 || [...c].some(e => e !== 0),
            m = 0;
        return m |= 1, m |= 4 * l, m |= 256 * u, m |= 512 * d, m |= 1024 * f, m |= 2048 * p, Gu(`trun`, 1, m, [Z(e.currentChunk.samples.length), Z(e.currentChunk.offset - e.currentChunk.moofOffset || 0), l ? Z(r[0]) : [], e.currentChunk.samples.map((e, a) => [u ? Z(t[a]) : [], d ? Z(n[a]) : [], f ? Z(r[a]) : [], p ? Au(i[a]) : []])])
    },
    Ld = e => Wu(`mfra`, null, [...e.map(Rd), zd()]),
    Rd = (e, t) => Gu(`tfra`, 1, 0, [Z(e.id), Z(63), Z(e.finalizedChunks.length), e.finalizedChunks.map(n => [ju(Ru(n.startTimestamp, e.timescale)), ju(n.moofOffset), Z(t + 1), Z(1), Z(1)])]),
    zd = () => Gu(`mfro`, 0, 0, [Z(0)]),
    Bd = {
        avc: `avc1`,
        hevc: `hvc1`,
        vp9: `vp09`,
        av1: `av01`
    },
    Vd = {
        avc: hd,
        hevc: gd,
        vp9: _d,
        av1: vd
    },
    Hd = {
        aac: `mp4a`,
        opus: `Opus`
    },
    Ud = {
        aac: bd,
        opus: xd
    },
    Wd = class {},
    Gd = class extends Wd {
        constructor() {
            super(...arguments), this.buffer = null
        }
    },
    Kd = class extends Wd {
        constructor(e) {
            if (super(), this.options = e, typeof e != `object`) throw TypeError(`StreamTarget requires an options object to be passed to its constructor.`);
            if (e.onData) {
                if (typeof e.onData != `function`) throw TypeError(`options.onData, when provided, must be a function.`);
                if (e.onData.length < 2) throw TypeError(`options.onData, when provided, must be a function that takes in at least two arguments (data and position). Ignoring the position argument, which specifies the byte offset at which the data is to be written, can lead to broken outputs.`)
            }
            if (e.chunked !== void 0 && typeof e.chunked != `boolean`) throw TypeError(`options.chunked, when provided, must be a boolean.`);
            if (e.chunkSize !== void 0 && (!Number.isInteger(e.chunkSize) || e.chunkSize < 1024)) throw TypeError(`options.chunkSize, when provided, must be an integer and not smaller than 1024.`)
        }
    },
    qd = class extends Wd {
        constructor(e, t) {
            if (super(), this.stream = e, this.options = t, !(e instanceof FileSystemWritableFileStream)) throw TypeError(`FileSystemWritableFileStreamTarget requires a FileSystemWritableFileStream instance.`);
            if (t !== void 0 && typeof t != `object`) throw TypeError(`FileSystemWritableFileStreamTarget's options, when provided, must be an object.`);
            if (t && t.chunkSize !== void 0 && (!Number.isInteger(t.chunkSize) || t.chunkSize <= 0)) throw TypeError(`options.chunkSize, when provided, must be a positive integer`)
        }
    },
    Jd, Yd, Xd = class {
        constructor() {
            this.pos = 0, q(this, Jd, new Uint8Array(8)), q(this, Yd, new DataView(K(this, Jd).buffer)), this.offsets = new WeakMap
        }
        seek(e) {
            this.pos = e
        }
        writeU32(e) {
            K(this, Yd).setUint32(0, e, !1), this.write(K(this, Jd).subarray(0, 4))
        }
        writeU64(e) {
            K(this, Yd).setUint32(0, Math.floor(e / 2 ** 32), !1), K(this, Yd).setUint32(4, e, !1), this.write(K(this, Jd).subarray(0, 8))
        }
        writeAscii(e) {
            for (let t = 0; t < e.length; t++) K(this, Yd).setUint8(t % 8, e.charCodeAt(t)), t % 8 == 7 && this.write(K(this, Jd));
            e.length % 8 != 0 && this.write(K(this, Jd).subarray(0, e.length % 8))
        }
        writeBox(e) {
            if (this.offsets.set(e, this.pos), e.contents && !e.children) this.writeBoxHeader(e, e.size ? ? e.contents.byteLength + 8), this.write(e.contents);
            else {
                let t = this.pos;
                if (this.writeBoxHeader(e, 0), e.contents && this.write(e.contents), e.children)
                    for (let t of e.children) t && this.writeBox(t);
                let n = this.pos,
                    r = e.size ? ? n - t;
                this.seek(t), this.writeBoxHeader(e, r), this.seek(n)
            }
        }
        writeBoxHeader(e, t) {
            this.writeU32(e.largeSize ? 1 : t), this.writeAscii(e.type), e.largeSize && this.writeU64(t)
        }
        measureBoxHeader(e) {
            return 8 + (e.largeSize ? 8 : 0)
        }
        patchBox(e) {
            let t = this.pos;
            this.seek(this.offsets.get(e)), this.writeBox(e), this.seek(t)
        }
        measureBox(e) {
            if (e.contents && !e.children) return this.measureBoxHeader(e) + e.contents.byteLength; {
                let t = this.measureBoxHeader(e);
                if (e.contents && (t += e.contents.byteLength), e.children)
                    for (let n of e.children) n && (t += this.measureBox(n));
                return t
            }
        }
    };
Jd = new WeakMap, Yd = new WeakMap;
var Zd, Qd, $d, ef, tf, nf, rf = class extends Xd {
    constructor(e) {
        super(), q(this, tf), q(this, Zd, void 0), q(this, Qd, new ArrayBuffer(2 ** 16)), q(this, $d, new Uint8Array(K(this, Qd))), q(this, ef, 0), wu(this, Zd, e)
    }
    write(e) {
        J(this, tf, nf).call(this, this.pos + e.byteLength), K(this, $d).set(e, this.pos), this.pos += e.byteLength, wu(this, ef, Math.max(K(this, ef), this.pos))
    }
    finalize() {
        J(this, tf, nf).call(this, this.pos), K(this, Zd).buffer = K(this, Qd).slice(0, Math.max(K(this, ef), this.pos))
    }
};
Zd = new WeakMap, Qd = new WeakMap, $d = new WeakMap, ef = new WeakMap, tf = new WeakSet, nf = function(e) {
    let t = K(this, Qd).byteLength;
    for (; t < e;) t *= 2;
    if (t === K(this, Qd).byteLength) return;
    let n = new ArrayBuffer(t),
        r = new Uint8Array(n);
    r.set(K(this, $d), 0), wu(this, Qd, n), wu(this, $d, r)
};
var af = 2 ** 24,
    of = 2,
    sf, cf, lf, uf, df, ff, pf, mf, hf, gf, _f, vf, yf, bf = class extends Xd {
        constructor(e) {
            super(), q(this, ff), q(this, mf), q(this, gf), q(this, vf), q(this, sf, void 0), q(this, cf, []), q(this, lf, void 0), q(this, uf, void 0), q(this, df, []), wu(this, sf, e), wu(this, lf, e.options ? .chunked ? ? !1), wu(this, uf, e.options ? .chunkSize ? ? af)
        }
        write(e) {
            K(this, cf).push({
                data: e.slice(),
                start: this.pos
            }), this.pos += e.byteLength
        }
        flush() {
            if (K(this, cf).length === 0) return;
            let e = [],
                t = [...K(this, cf)].sort((e, t) => e.start - t.start);
            e.push({
                start: t[0].start,
                size: t[0].data.byteLength
            });
            for (let n = 1; n < t.length; n++) {
                let r = e[e.length - 1],
                    i = t[n];
                i.start <= r.start + r.size ? r.size = Math.max(r.size, i.start + i.data.byteLength - r.start) : e.push({
                    start: i.start,
                    size: i.data.byteLength
                })
            }
            for (let t of e) {
                t.data = new Uint8Array(t.size);
                for (let e of K(this, cf)) t.start <= e.start && e.start < t.start + t.size && t.data.set(e.data, e.start - t.start);
                K(this, lf) ? (J(this, ff, pf).call(this, t.data, t.start), J(this, vf, yf).call(this)) : K(this, sf).options.onData ? .(t.data, t.start)
            }
            K(this, cf).length = 0
        }
        finalize() {
            K(this, lf) && J(this, vf, yf).call(this, !0)
        }
    };
sf = new WeakMap, cf = new WeakMap, lf = new WeakMap, uf = new WeakMap, df = new WeakMap, ff = new WeakSet, pf = function(e, t) {
    let n = K(this, df).findIndex(e => e.start <= t && t < e.start + K(this, uf));
    n === -1 && (n = J(this, gf, _f).call(this, t));
    let r = K(this, df)[n],
        i = t - r.start,
        a = e.subarray(0, Math.min(K(this, uf) - i, e.byteLength));
    r.data.set(a, i);
    let o = {
        start: i,
        end: i + a.byteLength
    };
    if (J(this, mf, hf).call(this, r, o), r.written[0].start === 0 && r.written[0].end === K(this, uf) && (r.shouldFlush = !0), K(this, df).length > of ) {
        for (let e = 0; e < K(this, df).length - 1; e++) K(this, df)[e].shouldFlush = !0;
        J(this, vf, yf).call(this)
    }
    a.byteLength < e.byteLength && J(this, ff, pf).call(this, e.subarray(a.byteLength), t + a.byteLength)
}, mf = new WeakSet, hf = function(e, t) {
    let n = 0,
        r = e.written.length - 1,
        i = -1;
    for (; n <= r;) {
        let a = Math.floor(n + (r - n + 1) / 2);
        e.written[a].start <= t.start ? (n = a + 1, i = a) : r = a - 1
    }
    for (e.written.splice(i + 1, 0, t), (i === -1 || e.written[i].end < t.start) && i++; i < e.written.length - 1 && e.written[i].end >= e.written[i + 1].start;) e.written[i].end = Math.max(e.written[i].end, e.written[i + 1].end), e.written.splice(i + 1, 1)
}, gf = new WeakSet, _f = function(e) {
    let t = {
        start: Math.floor(e / K(this, uf)) * K(this, uf),
        data: new Uint8Array(K(this, uf)),
        written: [],
        shouldFlush: !1
    };
    return K(this, df).push(t), K(this, df).sort((e, t) => e.start - t.start), K(this, df).indexOf(t)
}, vf = new WeakSet, yf = function(e = !1) {
    for (let t = 0; t < K(this, df).length; t++) {
        let n = K(this, df)[t];
        if (!(!n.shouldFlush && !e)) {
            for (let e of n.written) K(this, sf).options.onData ? .(n.data.subarray(e.start, e.end), n.start + e.start);
            K(this, df).splice(t--, 1)
        }
    }
};
var xf = class extends bf {
        constructor(e) {
            super(new Kd({
                onData: (t, n) => e.stream.write({
                    type: `write`,
                    data: t,
                    position: n
                }),
                chunked: !0,
                chunkSize: e.options ? .chunkSize
            }))
        }
    },
    Sf = 1e3,
    Cf = [`avc`, `hevc`, `vp9`, `av1`],
    wf = [`aac`, `opus`],
    Tf = 2082844800,
    Ef = [`strict`, `offset`, `cross-track-offset`],
    Q, $, Df, Of, kf, Af, jf, Mf, Nf, Pf, Ff, If, Lf, Rf, zf, Bf, Vf, Hf, Uf, Wf, Gf, Kf, qf, Jf, Yf, Xf, Zf, Qf, $f, ep, tp, np, rp, ip, ap, op, sp = class {
        constructor(e) {
            if (q(this, Lf), q(this, zf), q(this, Vf), q(this, Uf), q(this, Gf), q(this, qf), q(this, Yf), q(this, Zf), q(this, $f), q(this, tp), q(this, rp), q(this, ap), q(this, Q, void 0), q(this, $, void 0), q(this, Df, void 0), q(this, Of, void 0), q(this, kf, null), q(this, Af, null), q(this, jf, Math.floor(Date.now() / 1e3) + Tf), q(this, Mf, []), q(this, Nf, 1), q(this, Pf, []), q(this, Ff, []), q(this, If, !1), J(this, Lf, Rf).call(this, e), e.video = Hu(e.video), e.audio = Hu(e.audio), e.fastStart = Hu(e.fastStart), this.target = e.target, wu(this, Q, {
                    firstTimestampBehavior: `strict`,
                    ...e
                }), e.target instanceof Gd) wu(this, $, new rf(e.target));
            else if (e.target instanceof Kd) wu(this, $, new bf(e.target));
            else if (e.target instanceof qd) wu(this, $, new xf(e.target));
            else throw Error(`Invalid target: ${e.target}`);
            J(this, Uf, Wf).call(this), J(this, zf, Bf).call(this)
        }
        addVideoChunk(e, t, n, r) {
            if (!(e instanceof EncodedVideoChunk)) throw TypeError(`addVideoChunk's first argument (sample) must be of type EncodedVideoChunk.`);
            if (t && typeof t != `object`) throw TypeError(`addVideoChunk's second argument (meta), when provided, must be an object.`);
            if (n !== void 0 && (!Number.isFinite(n) || n < 0)) throw TypeError(`addVideoChunk's third argument (timestamp), when provided, must be a non-negative real number.`);
            if (r !== void 0 && !Number.isFinite(r)) throw TypeError(`addVideoChunk's fourth argument (compositionTimeOffset), when provided, must be a real number.`);
            let i = new Uint8Array(e.byteLength);
            e.copyTo(i), this.addVideoChunkRaw(i, e.type, n ? ? e.timestamp, e.duration, t, r)
        }
        addVideoChunkRaw(e, t, n, r, i, a) {
            if (!(e instanceof Uint8Array)) throw TypeError(`addVideoChunkRaw's first argument (data) must be an instance of Uint8Array.`);
            if (t !== `key` && t !== `delta`) throw TypeError(`addVideoChunkRaw's second argument (type) must be either 'key' or 'delta'.`);
            if (!Number.isFinite(n) || n < 0) throw TypeError(`addVideoChunkRaw's third argument (timestamp) must be a non-negative real number.`);
            if (!Number.isFinite(r) || r < 0) throw TypeError(`addVideoChunkRaw's fourth argument (duration) must be a non-negative real number.`);
            if (i && typeof i != `object`) throw TypeError(`addVideoChunkRaw's fifth argument (meta), when provided, must be an object.`);
            if (a !== void 0 && !Number.isFinite(a)) throw TypeError(`addVideoChunkRaw's sixth argument (compositionTimeOffset), when provided, must be a real number.`);
            if (J(this, ap, op).call(this), !K(this, Q).video) throw Error(`No video track declared.`);
            if (typeof K(this, Q).fastStart == `object` && K(this, kf).samples.length === K(this, Q).fastStart.expectedVideoChunks) throw Error(`Cannot add more video chunks than specified in 'fastStart' (${K(this,Q).fastStart.expectedVideoChunks}).`);
            let o = J(this, qf, Jf).call(this, K(this, kf), e, t, n, r, i, a);
            if (K(this, Q).fastStart === `fragmented` && K(this, Af)) {
                for (; K(this, Ff).length > 0 && K(this, Ff)[0].decodeTimestamp <= o.decodeTimestamp;) {
                    let e = K(this, Ff).shift();
                    J(this, Yf, Xf).call(this, K(this, Af), e)
                }
                o.decodeTimestamp <= K(this, Af).lastDecodeTimestamp ? J(this, Yf, Xf).call(this, K(this, kf), o) : K(this, Pf).push(o)
            } else J(this, Yf, Xf).call(this, K(this, kf), o)
        }
        addAudioChunk(e, t, n) {
            if (!(e instanceof EncodedAudioChunk)) throw TypeError(`addAudioChunk's first argument (sample) must be of type EncodedAudioChunk.`);
            if (t && typeof t != `object`) throw TypeError(`addAudioChunk's second argument (meta), when provided, must be an object.`);
            if (n !== void 0 && (!Number.isFinite(n) || n < 0)) throw TypeError(`addAudioChunk's third argument (timestamp), when provided, must be a non-negative real number.`);
            let r = new Uint8Array(e.byteLength);
            e.copyTo(r), this.addAudioChunkRaw(r, e.type, n ? ? e.timestamp, e.duration, t)
        }
        addAudioChunkRaw(e, t, n, r, i) {
            if (!(e instanceof Uint8Array)) throw TypeError(`addAudioChunkRaw's first argument (data) must be an instance of Uint8Array.`);
            if (t !== `key` && t !== `delta`) throw TypeError(`addAudioChunkRaw's second argument (type) must be either 'key' or 'delta'.`);
            if (!Number.isFinite(n) || n < 0) throw TypeError(`addAudioChunkRaw's third argument (timestamp) must be a non-negative real number.`);
            if (!Number.isFinite(r) || r < 0) throw TypeError(`addAudioChunkRaw's fourth argument (duration) must be a non-negative real number.`);
            if (i && typeof i != `object`) throw TypeError(`addAudioChunkRaw's fifth argument (meta), when provided, must be an object.`);
            if (J(this, ap, op).call(this), !K(this, Q).audio) throw Error(`No audio track declared.`);
            if (typeof K(this, Q).fastStart == `object` && K(this, Af).samples.length === K(this, Q).fastStart.expectedAudioChunks) throw Error(`Cannot add more audio chunks than specified in 'fastStart' (${K(this,Q).fastStart.expectedAudioChunks}).`);
            let a = J(this, qf, Jf).call(this, K(this, Af), e, t, n, r, i);
            if (K(this, Q).fastStart === `fragmented` && K(this, kf)) {
                for (; K(this, Pf).length > 0 && K(this, Pf)[0].decodeTimestamp <= a.decodeTimestamp;) {
                    let e = K(this, Pf).shift();
                    J(this, Yf, Xf).call(this, K(this, kf), e)
                }
                a.decodeTimestamp <= K(this, kf).lastDecodeTimestamp ? J(this, Yf, Xf).call(this, K(this, Af), a) : K(this, Ff).push(a)
            } else J(this, Yf, Xf).call(this, K(this, Af), a)
        }
        finalize() {
            if (K(this, If)) throw Error(`Cannot finalize a muxer more than once.`);
            if (K(this, Q).fastStart === `fragmented`) {
                for (let e of K(this, Pf)) J(this, Yf, Xf).call(this, K(this, kf), e);
                for (let e of K(this, Ff)) J(this, Yf, Xf).call(this, K(this, Af), e);
                J(this, tp, np).call(this, !1)
            } else K(this, kf) && J(this, $f, ep).call(this, K(this, kf)), K(this, Af) && J(this, $f, ep).call(this, K(this, Af));
            let e = [K(this, kf), K(this, Af)].filter(Boolean);
            if (K(this, Q).fastStart === `in-memory`) {
                let t;
                for (let n = 0; n < 2; n++) {
                    let n = Yu(e, K(this, jf)),
                        r = K(this, $).measureBox(n);
                    t = K(this, $).measureBox(K(this, Of));
                    let i = K(this, $).pos + r + t;
                    for (let e of K(this, Mf)) {
                        e.offset = i;
                        for (let {
                                data: n
                            } of e.samples) i += n.byteLength, t += n.byteLength
                    }
                    if (i < 2 ** 32) break;
                    t >= 2 ** 32 && (K(this, Of).largeSize = !0)
                }
                let n = Yu(e, K(this, jf));
                K(this, $).writeBox(n), K(this, Of).size = t, K(this, $).writeBox(K(this, Of));
                for (let e of K(this, Mf))
                    for (let t of e.samples) K(this, $).write(t.data), t.data = null
            } else if (K(this, Q).fastStart === `fragmented`) {
                let t = K(this, $).pos,
                    n = Ld(e);
                K(this, $).writeBox(n);
                let r = K(this, $).pos - t;
                K(this, $).seek(K(this, $).pos - 4), K(this, $).writeU32(r)
            } else {
                let t = K(this, $).offsets.get(K(this, Of)),
                    n = K(this, $).pos - t;
                K(this, Of).size = n, K(this, Of).largeSize = n >= 2 ** 32, K(this, $).patchBox(K(this, Of));
                let r = Yu(e, K(this, jf));
                if (typeof K(this, Q).fastStart == `object`) {
                    K(this, $).seek(K(this, Df)), K(this, $).writeBox(r);
                    let e = t - K(this, $).pos;
                    K(this, $).writeBox(Ju(e))
                } else K(this, $).writeBox(r)
            }
            J(this, rp, ip).call(this), K(this, $).finalize(), wu(this, If, !0)
        }
    };
Q = new WeakMap, $ = new WeakMap, Df = new WeakMap, Of = new WeakMap, kf = new WeakMap, Af = new WeakMap, jf = new WeakMap, Mf = new WeakMap, Nf = new WeakMap, Pf = new WeakMap, Ff = new WeakMap, If = new WeakMap, Lf = new WeakSet, Rf = function(e) {
    if (typeof e != `object`) throw TypeError(`The muxer requires an options object to be passed to its constructor.`);
    if (!(e.target instanceof Wd)) throw TypeError(`The target must be provided and an instance of Target.`);
    if (e.video) {
        if (!Cf.includes(e.video.codec)) throw TypeError(`Unsupported video codec: ${e.video.codec}`);
        if (!Number.isInteger(e.video.width) || e.video.width <= 0) throw TypeError(`Invalid video width: ${e.video.width}. Must be a positive integer.`);
        if (!Number.isInteger(e.video.height) || e.video.height <= 0) throw TypeError(`Invalid video height: ${e.video.height}. Must be a positive integer.`);
        let t = e.video.rotation;
        if (typeof t == `number` && ![0, 90, 180, 270].includes(t)) throw TypeError(`Invalid video rotation: ${t}. Has to be 0, 90, 180 or 270.`);
        if (Array.isArray(t) && (t.length !== 9 || t.some(e => typeof e != `number`))) throw TypeError(`Invalid video transformation matrix: ${t.join()}`);
        if (e.video.frameRate !== void 0 && (!Number.isInteger(e.video.frameRate) || e.video.frameRate <= 0)) throw TypeError(`Invalid video frame rate: ${e.video.frameRate}. Must be a positive integer.`)
    }
    if (e.audio) {
        if (!wf.includes(e.audio.codec)) throw TypeError(`Unsupported audio codec: ${e.audio.codec}`);
        if (!Number.isInteger(e.audio.numberOfChannels) || e.audio.numberOfChannels <= 0) throw TypeError(`Invalid number of audio channels: ${e.audio.numberOfChannels}. Must be a positive integer.`);
        if (!Number.isInteger(e.audio.sampleRate) || e.audio.sampleRate <= 0) throw TypeError(`Invalid audio sample rate: ${e.audio.sampleRate}. Must be a positive integer.`)
    }
    if (e.firstTimestampBehavior && !Ef.includes(e.firstTimestampBehavior)) throw TypeError(`Invalid first timestamp behavior: ${e.firstTimestampBehavior}`);
    if (typeof e.fastStart == `object`) {
        if (e.video) {
            if (e.fastStart.expectedVideoChunks === void 0) throw TypeError(`'fastStart' is an object but is missing property 'expectedVideoChunks'.`);
            if (!Number.isInteger(e.fastStart.expectedVideoChunks) || e.fastStart.expectedVideoChunks < 0) throw TypeError(`'expectedVideoChunks' must be a non-negative integer.`)
        }
        if (e.audio) {
            if (e.fastStart.expectedAudioChunks === void 0) throw TypeError(`'fastStart' is an object but is missing property 'expectedAudioChunks'.`);
            if (!Number.isInteger(e.fastStart.expectedAudioChunks) || e.fastStart.expectedAudioChunks < 0) throw TypeError(`'expectedAudioChunks' must be a non-negative integer.`)
        }
    } else if (![!1, `in-memory`, `fragmented`].includes(e.fastStart)) throw TypeError(`'fastStart' option must be false, 'in-memory', 'fragmented' or an object.`);
    if (e.minFragmentDuration !== void 0 && (!Number.isFinite(e.minFragmentDuration) || e.minFragmentDuration < 0)) throw TypeError(`'minFragmentDuration' must be a non-negative number.`)
}, zf = new WeakSet, Bf = function() {
    if (K(this, $).writeBox(Ku({
            holdsAvc: K(this, Q).video ? .codec === `avc`,
            fragmented: K(this, Q).fastStart === `fragmented`
        })), wu(this, Df, K(this, $).pos), K(this, Q).fastStart === `in-memory`) wu(this, Of, qu(!1));
    else if (K(this, Q).fastStart !== `fragmented`) {
        if (typeof K(this, Q).fastStart == `object`) {
            let e = J(this, Vf, Hf).call(this);
            K(this, $).seek(K(this, $).pos + e)
        }
        wu(this, Of, qu(!0)), K(this, $).writeBox(K(this, Of))
    }
    J(this, rp, ip).call(this)
}, Vf = new WeakSet, Hf = function() {
    if (typeof K(this, Q).fastStart != `object`) return;
    let e = 0,
        t = [K(this, Q).fastStart.expectedVideoChunks, K(this, Q).fastStart.expectedAudioChunks];
    for (let n of t) n && (e += 8 * Math.ceil(2 / 3 * n), e += 4 * n, e += 12 * Math.ceil(2 / 3 * n), e += 4 * n, e += 8 * n);
    return e += 4096, e
}, Uf = new WeakSet, Wf = function() {
    if (K(this, Q).video && wu(this, kf, {
            id: 1,
            info: {
                type: `video`,
                codec: K(this, Q).video.codec,
                width: K(this, Q).video.width,
                height: K(this, Q).video.height,
                rotation: K(this, Q).video.rotation ? ? 0,
                decoderConfig: null
            },
            timescale: K(this, Q).video.frameRate ? ? 57600,
            samples: [],
            finalizedChunks: [],
            currentChunk: null,
            firstDecodeTimestamp: void 0,
            lastDecodeTimestamp: -1,
            timeToSampleTable: [],
            compositionTimeOffsetTable: [],
            lastTimescaleUnits: null,
            lastSample: null,
            compactlyCodedChunkTable: []
        }), K(this, Q).audio && (wu(this, Af, {
            id: K(this, Q).video ? 2 : 1,
            info: {
                type: `audio`,
                codec: K(this, Q).audio.codec,
                numberOfChannels: K(this, Q).audio.numberOfChannels,
                sampleRate: K(this, Q).audio.sampleRate,
                decoderConfig: null
            },
            timescale: K(this, Q).audio.sampleRate,
            samples: [],
            finalizedChunks: [],
            currentChunk: null,
            firstDecodeTimestamp: void 0,
            lastDecodeTimestamp: -1,
            timeToSampleTable: [],
            compositionTimeOffsetTable: [],
            lastTimescaleUnits: null,
            lastSample: null,
            compactlyCodedChunkTable: []
        }), K(this, Q).audio.codec === `aac`)) {
        let e = J(this, Gf, Kf).call(this, 2, K(this, Q).audio.sampleRate, K(this, Q).audio.numberOfChannels);
        K(this, Af).info.decoderConfig = {
            codec: K(this, Q).audio.codec,
            description: e,
            numberOfChannels: K(this, Q).audio.numberOfChannels,
            sampleRate: K(this, Q).audio.sampleRate
        }
    }
}, Gf = new WeakSet, Kf = function(e, t, n) {
    let r = [96e3, 88200, 64e3, 48e3, 44100, 32e3, 24e3, 22050, 16e3, 12e3, 11025, 8e3, 7350].indexOf(t),
        i = n,
        a = ``;
    a += e.toString(2).padStart(5, `0`), a += r.toString(2).padStart(4, `0`), r === 15 && (a += t.toString(2).padStart(24, `0`)), a += i.toString(2).padStart(4, `0`);
    let o = Math.ceil(a.length / 8) * 8;
    a = a.padEnd(o, `0`);
    let s = new Uint8Array(a.length / 8);
    for (let e = 0; e < a.length; e += 8) s[e / 8] = parseInt(a.slice(e, e + 8), 2);
    return s
}, qf = new WeakSet, Jf = function(e, t, n, r, i, a, o) {
    let s = r / 1e6,
        c = (r - (o ? ? 0)) / 1e6,
        l = i / 1e6,
        u = J(this, Zf, Qf).call(this, s, c, e);
    return s = u.presentationTimestamp, c = u.decodeTimestamp, a ? .decoderConfig && (e.info.decoderConfig === null ? e.info.decoderConfig = a.decoderConfig : Object.assign(e.info.decoderConfig, a.decoderConfig)), {
        presentationTimestamp: s,
        decodeTimestamp: c,
        duration: l,
        data: t,
        size: t.byteLength,
        type: n,
        timescaleUnitsToNextSample: Ru(l, e.timescale)
    }
}, Yf = new WeakSet, Xf = function(e, t) {
    K(this, Q).fastStart !== `fragmented` && e.samples.push(t);
    let n = Ru(t.presentationTimestamp - t.decodeTimestamp, e.timescale);
    if (e.lastTimescaleUnits !== null) {
        let r = Ru(t.decodeTimestamp, e.timescale, !1),
            i = Math.round(r - e.lastTimescaleUnits);
        if (e.lastTimescaleUnits += i, e.lastSample.timescaleUnitsToNextSample = i, K(this, Q).fastStart !== `fragmented`) {
            let t = Iu(e.timeToSampleTable);
            t.sampleCount === 1 ? (t.sampleDelta = i, t.sampleCount++) : t.sampleDelta === i ? t.sampleCount++ : (t.sampleCount--, e.timeToSampleTable.push({
                sampleCount: 2,
                sampleDelta: i
            }));
            let r = Iu(e.compositionTimeOffsetTable);
            r.sampleCompositionTimeOffset === n ? r.sampleCount++ : e.compositionTimeOffsetTable.push({
                sampleCount: 1,
                sampleCompositionTimeOffset: n
            })
        }
    } else e.lastTimescaleUnits = 0, K(this, Q).fastStart !== `fragmented` && (e.timeToSampleTable.push({
        sampleCount: 1,
        sampleDelta: Ru(t.duration, e.timescale)
    }), e.compositionTimeOffsetTable.push({
        sampleCount: 1,
        sampleCompositionTimeOffset: n
    }));
    e.lastSample = t;
    let r = !1;
    if (!e.currentChunk) r = !0;
    else {
        let n = t.presentationTimestamp - e.currentChunk.startTimestamp;
        if (K(this, Q).fastStart === `fragmented`) {
            let i = K(this, kf) ? ? K(this, Af),
                a = K(this, Q).minFragmentDuration ? ? 1;
            e === i && t.type === `key` && n >= a && (r = !0, J(this, tp, np).call(this))
        } else r = n >= .5
    }
    r && (e.currentChunk && J(this, $f, ep).call(this, e), e.currentChunk = {
        startTimestamp: t.presentationTimestamp,
        samples: []
    }), e.currentChunk.samples.push(t)
}, Zf = new WeakSet, Qf = function(e, t, n) {
    let r = K(this, Q).firstTimestampBehavior === `strict`,
        i = n.lastDecodeTimestamp === -1;
    if (r && i && t !== 0) throw Error(`The first chunk for your media track must have a timestamp of 0 (received DTS=${t}).Non-zero first timestamps are often caused by directly piping frames or audio data from a MediaStreamTrack into the encoder. Their timestamps are typically relative to the age of thedocument, which is probably what you want.

If you want to offset all timestamps of a track such that the first one is zero, set firstTimestampBehavior: 'offset' in the options.
`);
    if (K(this, Q).firstTimestampBehavior === `offset` || K(this, Q).firstTimestampBehavior === `cross-track-offset`) {
        n.firstDecodeTimestamp === void 0 && (n.firstDecodeTimestamp = t);
        let r;
        r = K(this, Q).firstTimestampBehavior === `offset` ? n.firstDecodeTimestamp : Math.min(K(this, kf) ? .firstDecodeTimestamp ? ? 1 / 0, K(this, Af) ? .firstDecodeTimestamp ? ? 1 / 0), t -= r, e -= r
    }
    if (t < n.lastDecodeTimestamp) throw Error(`Timestamps must be monotonically increasing (DTS went from ${n.lastDecodeTimestamp*1e6} to ${t*1e6}).`);
    return n.lastDecodeTimestamp = t, {
        presentationTimestamp: e,
        decodeTimestamp: t
    }
}, $f = new WeakSet, ep = function(e) {
    if (K(this, Q).fastStart === `fragmented`) throw Error(`Can't finalize individual chunks if 'fastStart' is set to 'fragmented'.`);
    if (e.currentChunk) {
        if (e.finalizedChunks.push(e.currentChunk), K(this, Mf).push(e.currentChunk), (e.compactlyCodedChunkTable.length === 0 || Iu(e.compactlyCodedChunkTable).samplesPerChunk !== e.currentChunk.samples.length) && e.compactlyCodedChunkTable.push({
                firstChunk: e.finalizedChunks.length,
                samplesPerChunk: e.currentChunk.samples.length
            }), K(this, Q).fastStart === `in-memory`) {
            e.currentChunk.offset = 0;
            return
        }
        e.currentChunk.offset = K(this, $).pos;
        for (let t of e.currentChunk.samples) K(this, $).write(t.data), t.data = null;
        J(this, rp, ip).call(this)
    }
}, tp = new WeakSet, np = function(e = !0) {
    if (K(this, Q).fastStart !== `fragmented`) throw Error(`Can't finalize a fragment unless 'fastStart' is set to 'fragmented'.`);
    let t = [K(this, kf), K(this, Af)].filter(e => e && e.currentChunk);
    if (t.length === 0) return;
    let n = Tu(this, Nf)._++;
    if (n === 1) {
        let e = Yu(t, K(this, jf), !0);
        K(this, $).writeBox(e)
    }
    let r = K(this, $).pos,
        i = Ad(n, t);
    K(this, $).writeBox(i); {
        let e = qu(!1),
            n = 0;
        for (let e of t)
            for (let t of e.currentChunk.samples) n += t.size;
        let r = K(this, $).measureBox(e) + n;
        r >= 2 ** 32 && (e.largeSize = !0, r = K(this, $).measureBox(e) + n), e.size = r, K(this, $).writeBox(e)
    }
    for (let e of t) {
        e.currentChunk.offset = K(this, $).pos, e.currentChunk.moofOffset = r;
        for (let t of e.currentChunk.samples) K(this, $).write(t.data), t.data = null
    }
    let a = K(this, $).pos;
    K(this, $).seek(K(this, $).offsets.get(i));
    let o = Ad(n, t);
    K(this, $).writeBox(o), K(this, $).seek(a);
    for (let e of t) e.finalizedChunks.push(e.currentChunk), K(this, Mf).push(e.currentChunk), e.currentChunk = null;
    e && J(this, rp, ip).call(this)
}, rp = new WeakSet, ip = function() {
    K(this, $) instanceof bf && K(this, $).flush()
}, ap = new WeakSet, op = function() {
    if (K(this, If)) throw Error(`Cannot add new video or audio chunks after the file has been finalized.`)
};
var cp = 48e3,
    lp = 2;
async function up() {
    for (let e of [{
            codec: `mp4a.40.2`,
            muxer: `aac`
        }, {
            codec: `opus`,
            muxer: `opus`
        }]) try {
        let {
            supported: t
        } = await AudioEncoder.isConfigSupported({
            codec: e.codec,
            sampleRate: cp,
            numberOfChannels: lp,
            bitrate: 128e3
        });
        if (t) return e
    } catch {}
    return null
}
async function dp(e, t, n) {
    let r = e * t > 1920 * 1920 ? [`avc1.640033`, `avc1.640034`, `avc1.4d0033`] : [`avc1.640028`, `avc1.4d0028`, `avc1.42e028`];
    for (let i of r) try {
        let {
            supported: r
        } = await VideoEncoder.isConfigSupported({
            codec: i,
            width: e,
            height: t,
            framerate: n
        });
        if (r) return i
    } catch {}
    return r[0]
}

function fp(e, t) {
    return new Promise(n => {
        let r = () => {
            e.removeEventListener(`seeked`, r), n()
        };
        e.addEventListener(`seeked`, r), e.currentTime = Math.min(Math.max(t, 0), Math.max(0, e.duration - .001))
    })
}

function pp(e) {
    return new Promise((t, n) => {
        let r = document.createElement(`video`);
        r.muted = !0, r.playsInline = !0, r.preload = `auto`, r.crossOrigin = `anonymous`, r.src = e, r.addEventListener(`loadeddata`, () => t(r), {
            once: !0
        }), r.addEventListener(`error`, () => n(Error(`Could not decode a clip for export.`)), {
            once: !0
        })
    })
}
async function mp(e, t, n, r) {
    if (r <= 0) return null;
    let i = new(window.OfflineAudioContext || window.webkitOfflineAudioContext)(lp, Math.ceil(r * cp), cp),
        a = n;
    for (let n = 0; n < e.length; n++) {
        try {
            let t = await e[n].file.arrayBuffer(),
                r = await i.decodeAudioData(t.slice(0)),
                o = i.createBufferSource();
            o.buffer = r, o.connect(i.destination), o.start(a)
        } catch {}
        a += t[n]
    }
    return i.startRendering()
}

function hp(e) {
    return new Promise((t, n) => {
        let r = new Image;
        r.onload = () => t(r), r.onerror = () => n(Error(`Could not load the cover image.`)), r.src = e
    })
}
async function gp(e, t, n, r) {
    let i = null,
        a = new AudioEncoder({
            output: (t, n) => e.addAudioChunk(t, n),
            error: e => {
                i = e
            }
        });
    a.configure({
        codec: n,
        sampleRate: cp,
        numberOfChannels: lp,
        bitrate: 128e3
    });
    let o = 1024,
        s = t.length,
        c = t.getChannelData(0),
        l = t.numberOfChannels > 1 ? t.getChannelData(1) : c;
    for (let e = 0; e < s; e += o) {
        if (i) throw i;
        let t = Math.min(o, s - e),
            n = new Float32Array(t * lp);
        n.set(c.subarray(e, e + t), 0), n.set(l.subarray(e, e + t), t);
        let u = new AudioData({
            format: `f32-planar`,
            sampleRate: cp,
            numberOfFrames: t,
            numberOfChannels: lp,
            timestamp: Math.round(e / cp * 1e6),
            data: n
        });
        a.encode(u), u.close(), a.encodeQueueSize > 16 && await new Promise(e => setTimeout(e, 0)), r({
            phase: `audio`,
            progress: Math.min(1, (e + t) / s)
        })
    }
    if (await a.flush(), a.close(), i) throw i
}
async function _p(e, t, n) {
    let {
        width: r,
        height: i,
        fps: a
    } = t;
    if (!e.clips.length) throw Error(`Add at least one clip before exporting.`);
    let o = await Promise.all(e.clips.map(e => pp(e.url))),
        s = o.map((t, n) => {
            let r = Number.isFinite(t.duration) && t.duration > 0 ? t.duration : e.clips[n].duration;
            return Math.max(.1, r)
        }),
        c = Math.round(1e6 / a),
        l = s.map(e => Math.max(1, Math.round(e * a))),
        u = l.reduce((e, t) => e + t, 0),
        d = e.cover,
        f = !!d.image && d.durationSec > 0,
        p = f ? Math.max(1, Math.round(d.durationSec * a)) : 0,
        m = f && d.position === `start` ? p : 0,
        h = f && d.position === `end` ? p : 0,
        g = m + u + h,
        _ = g / a,
        v = m / a,
        y = e.layout.muteAudio ? null : await up(),
        b = new sp({
            target: new Gd,
            video: {
                codec: `avc`,
                width: r,
                height: i
            },
            ...y ? {
                audio: {
                    codec: y.muxer,
                    numberOfChannels: lp,
                    sampleRate: cp
                }
            } : {},
            fastStart: `in-memory`,
            firstTimestampBehavior: `offset`
        });
    if (y) {
        let t = await mp(e.clips, s, v, _);
        t && await gp(b, t, y.codec, n)
    }
    let x = f ? await hp(d.image) : null,
        S = await dp(r, i, a),
        C = null,
        w = new VideoEncoder({
            output: (e, t) => b.addVideoChunk(e, t),
            error: e => {
                C = e
            }
        });
    w.configure({
        codec: S,
        width: r,
        height: i,
        framerate: a,
        bitrate: r * i > 1920 * 1920 ? 4e7 : 12e6,
        latencyMode: `quality`,
        avc: {
            format: `avc`
        }
    });
    let T = new OffscreenCanvas(r, i),
        E = T.getContext(`2d`, {
            alpha: !1
        });
    if (!E) throw Error(`Could not create a 2D canvas context for export.`);
    let D = 0,
        O = () => {
            yu(E, r, i, e, x, x ? .naturalWidth ? ? 0, x ? .naturalHeight ? ? 0);
            let t = new VideoFrame(T, {
                timestamp: D * c,
                duration: c
            });
            w.encode(t, {
                keyFrame: D % (a * 2) == 0
            }), t.close(), D++, n({
                phase: `video`,
                progress: D / g
            })
        },
        k = (t, o) => {
            vu({
                ctx: E,
                width: r,
                height: i,
                project: e,
                source: t,
                sourceW: t.videoWidth,
                sourceH: t.videoHeight,
                activeIndex: o
            });
            let s = new VideoFrame(T, {
                timestamp: D * c,
                duration: c
            });
            w.encode(s, {
                keyFrame: D % (a * 2) == 0
            }), s.close(), D++, n({
                phase: `video`,
                progress: D / g
            })
        },
        A = (e, t, n) => new Promise((r, i) => {
            let o = 1 / a,
                s = 0,
                c = 0,
                l = !1,
                u = () => {
                    l || (l = !0, e.onended = null, e.pause(), r())
                },
                d = (r, a) => {
                    try {
                        if (C) return i(C);
                        for (; s < n && c <= a.mediaTime + 1e-4;) k(e, t), s++, c += o;
                        if (s >= n) return u();
                        if (w.encodeQueueSize > 30) {
                            e.pause();
                            let t = () => {
                                if (!l) {
                                    if (w.encodeQueueSize > 10) return void setTimeout(t, 8);
                                    e.play().then(() => e.requestVideoFrameCallback(d)).catch(i)
                                }
                            };
                            setTimeout(t, 8)
                        } else e.requestVideoFrameCallback(d)
                    } catch (e) {
                        i(e)
                    }
                };
            e.onended = () => {
                try {
                    for (; s < n;) k(e, t), s++
                } catch (e) {
                    return i(e)
                }
                u()
            }, e.requestVideoFrameCallback(d)
        }),
        ee = async (e, t, n) => {
            for (let r = 0; r < n; r++) {
                if (C) throw C;
                await fp(e, r / a), k(e, t), w.encodeQueueSize > 8 && await new Promise(e => setTimeout(e, 0))
            }
        },
        te = typeof HTMLVideoElement < `u` && `requestVideoFrameCallback` in HTMLVideoElement.prototype;
    for (let e = 0; e < m; e++) {
        if (C) throw C;
        O(), w.encodeQueueSize > 8 && await new Promise(e => setTimeout(e, 0))
    }
    for (let e = 0; e < o.length; e++) {
        let t = o[e],
            n = l[e],
            r = !1;
        if (te) {
            t.currentTime = 0;
            try {
                await t.play(), r = !0
            } catch {
                r = !1
            }
        }
        if (r ? await A(t, e, n) : await ee(t, e, n), C) throw C
    }
    for (let e = 0; e < h; e++) {
        if (C) throw C;
        O(), w.encodeQueueSize > 8 && await new Promise(e => setTimeout(e, 0))
    }
    if (await w.flush(), w.close(), C) throw C;
    n({
        phase: `finalizing`,
        progress: 1
    }), b.finalize();
    let {
        buffer: j
    } = b.target;
    return o.forEach(e => {
        e.src = ``, e.load()
    }), new Blob([j], {
        type: `video/mp4`
    })
}

function vp() {
    let e = [];
    return typeof VideoEncoder > `u` && e.push(`VideoEncoder`), typeof AudioEncoder > `u` && e.push(`AudioEncoder`), typeof VideoFrame > `u` && e.push(`VideoFrame`), typeof OffscreenCanvas > `u` && e.push(`OffscreenCanvas`), {
        ok: e.length === 0,
        missing: e
    }
}

function yp() {
    let {
        dict: e,
        lang: t
    } = Vi(), n = H(oo), r = H(e => e.layout.muteAudio), i = H(e => e.setLayout), [a, o] = (0, b.useState)({
        ok: !0,
        missing: []
    });
    (0, b.useEffect)(() => o(vp()), []);
    let [s, c] = (0, b.useState)(`idle`), [l, u] = (0, b.useState)(null), d = () => l ? l.phase === `audio` ? e.exportPanel.progressAudio : l.phase === `video` ? e.exportPanel.progressVideo : e.exportPanel.progressFinalizing : ``, f = async () => {
        if (!n.clips.length || s === `exporting`) return;
        c(`exporting`), u({
            phase: `audio`,
            progress: 0
        });
        let e = n.clips.length,
            r = Date.now();
        La(`export_started`, {
            resolution: `hd`,
            clips: e,
            locale: t
        });
        try {
            await Mi();
            let i = Oi.hd,
                a = await _p(n, {
                    width: i.width,
                    height: i.height,
                    fps: 30
                }, u),
                o = URL.createObjectURL(a),
                s = document.createElement(`a`);
            s.href = o, s.download = `rankter-${Date.now()}.mp4`, document.body.appendChild(s), s.click(), s.remove(), setTimeout(() => URL.revokeObjectURL(o), 4e3), c(`done`), La(`export_completed`, {
                resolution: `hd`,
                clips: e,
                locale: t,
                duration_ms: Date.now() - r
            })
        } catch (n) {
            console.error(`[rankter] export failed:`, n), c(`idle`), La(`export_failed`, {
                resolution: `hd`,
                clips: e,
                locale: t,
                reason: n.name || `Error`
            }), alert(n.message)
        }
    }, p = (0, b.useRef)(f);
    p.current = f, (0, b.useEffect)(() => {
        let e = () => void p.current();
        return window.addEventListener(Co, e), () => window.removeEventListener(Co, e)
    }, []);
    let m = l ? Math.round(l.progress * 100) : 0;
    return a.ok ? (0, y.jsxs)(`div`, {
        className: `panel`,
        children: [(0, y.jsx)(`h2`, {
            className: `panel__title`,
            children: e.exportPanel.heading
        }), (0, y.jsxs)(`div`, {
            className: `field`,
            children: [(0, y.jsx)(`div`, {
                className: `field__label`,
                children: (0, y.jsx)(`span`, {
                    children: e.exportPanel.resolution
                })
            }), (0, y.jsx)(`p`, {
                className: `note`,
                children: Oi.hd.label
            })]
        }), (0, y.jsx)(`div`, {
            className: `field`,
            children: (0, y.jsxs)(`div`, {
                className: `field__label`,
                children: [(0, y.jsx)(`span`, {
                    children: e.exportPanel.muteAudio
                }), (0, y.jsx)(`button`, {
                    type: `button`,
                    className: `toggle${r?` toggle--on`:``}`,
                    role: `switch`,
                    "aria-checked": r,
                    onClick: () => i({
                        muteAudio: !r
                    }),
                    "data-testid": `mute-audio`,
                    children: (0, y.jsx)(`span`, {
                        className: `toggle__knob`
                    })
                })]
            })
        }), (0, y.jsx)(`button`, {
            className: `btn btn--primary btn--block`,
            onClick: f,
            disabled: !n.clips.length || s === `exporting`,
            "data-testid": `export`,
            children: s === `exporting` ? `${d()} ${m}%` : (0, y.jsxs)(y.Fragment, {
                children: [(0, y.jsx)(vo, {}), ` `, e.exportPanel.button]
            })
        }), !n.clips.length && (0, y.jsx)(`p`, {
            className: `note`,
            children: e.exportPanel.needClips
        }), s === `exporting` && (0, y.jsxs)(`div`, {
            style: {
                marginTop: 12
            },
            children: [(0, y.jsx)(`div`, {
                className: `progress`,
                children: (0, y.jsx)(`div`, {
                    className: `progress__bar`,
                    style: {
                        width: `${m}%`
                    },
                    "data-testid": `progress-bar`
                })
            }), (0, y.jsx)(`p`, {
                className: `note`,
                children: d()
            })]
        }), s === `done` && (0, y.jsxs)(`p`, {
            className: `note`,
            "data-testid": `export-done`,
            children: [`✅ `, e.exportPanel.done]
        })]
    }) : (0, y.jsxs)(`div`, {
        className: `panel`,
        children: [(0, y.jsx)(`h2`, {
            className: `panel__title`,
            children: e.exportPanel.heading
        }), (0, y.jsxs)(`div`, {
            className: `banner`,
            children: [(0, y.jsx)(`h3`, {
                children: e.exportPanel.unsupported
            }), (0, y.jsx)(`p`, {
                children: e.exportPanel.unsupportedDetail
            })]
        })]
    })
}

function bp() {
    let {
        dict: e,
        lang: t
    } = Vi(), {
        seo: n
    } = e, r = da(t);
    return (0, y.jsxs)(`section`, {
        className: `seo`,
        children: [(0, y.jsx)(`h1`, {
            children: n.aboutHeading
        }), (0, y.jsx)(`p`, {
            children: n.aboutBody
        }), (0, y.jsx)(`h2`, {
            children: n.howHeading
        }), (0, y.jsx)(`ol`, {
            children: n.steps.map((e, t) => (0, y.jsx)(`li`, {
                children: e
            }, t))
        }), (0, y.jsx)(`h2`, {
            children: n.faqHeading
        }), (0, y.jsx)(`div`, {
            children: n.faqs.map((e, t) => (0, y.jsxs)(`div`, {
                className: `faq__item`,
                children: [(0, y.jsx)(`h3`, {
                    children: e.q
                }), (0, y.jsx)(`p`, {
                    children: e.a
                })]
            }, t))
        }), r.length > 0 && (0, y.jsxs)(y.Fragment, {
            children: [(0, y.jsx)(`h2`, {
                children: e.header.guidesLink
            }), (0, y.jsx)(`ul`, {
                className: `guide__list`,
                children: r.map(({
                    slug: e,
                    content: n
                }) => (0, y.jsxs)(`li`, {
                    children: [(0, y.jsx)(Gr, {
                        to: Ri(t, e),
                        children: n.h1
                    }), (0, y.jsx)(`span`, {
                        className: `guide__list-desc`,
                        children: n.description
                    })]
                }, e))
            })]
        })]
    })
}
var xp = (e, t = ``) => `${yi}${Ri(e,t)}`;

function Sp({
    lang: e,
    path: t = ``,
    title: n,
    description: r,
    ogTitle: i,
    ogDescription: a,
    faqs: o,
    availableLocales: s
}) {
    let c = Pi(e),
        l = Ei(e),
        u = l ? (s ? ? wi).filter(Ei) : [],
        d = u.includes(`en`),
        f = {
            title: n ? ? c.meta.title,
            description: r ? ? c.meta.description,
            ogTitle: i ? ? n ? ? c.meta.ogTitle,
            ogDescription: a ? ? r ? ? c.meta.ogDescription,
            keywords: c.meta.keywords
        },
        p = xp(e, t),
        m = `${yi}/og-image.png`,
        h = {
            "@context": `https://schema.org`,
            "@type": `WebApplication`,
            name: bi,
            description: f.description,
            applicationCategory: `MultimediaApplication`,
            operatingSystem: `Web`,
            url: p,
            inLanguage: e,
            browserRequirements: `Requires a Chromium-based browser with WebCodecs.`,
            offers: {
                "@type": `Offer`,
                price: `0`,
                priceCurrency: `USD`
            }
        },
        g = o ? ? c.seo.faqs,
        _ = {
            "@context": `https://schema.org`,
            "@type": `FAQPage`,
            inLanguage: e,
            mainEntity: g.map(e => ({
                "@type": `Question`,
                name: e.q,
                acceptedAnswer: {
                    "@type": `Answer`,
                    text: e.a
                }
            }))
        };
    return (0, y.jsxs)(_i, {
        children: [(0, y.jsx)(`html`, {
            lang: e
        }), (0, y.jsx)(`title`, {
            children: f.title
        }), (0, y.jsx)(`meta`, {
            name: `description`,
            content: f.description
        }), (0, y.jsx)(`meta`, {
            name: `keywords`,
            content: f.keywords
        }), (0, y.jsx)(`meta`, {
            name: `robots`,
            content: l ? `index, follow, max-image-preview:large, max-snippet:-1` : `noindex, follow`
        }), (0, y.jsx)(`link`, {
            rel: `canonical`,
            href: p
        }), u.map(e => (0, y.jsx)(`link`, {
            rel: `alternate`,
            hrefLang: e,
            href: xp(e, t)
        }, e)), d && (0, y.jsx)(`link`, {
            rel: `alternate`,
            hrefLang: `x-default`,
            href: xp(`en`, t)
        }), (0, y.jsx)(`meta`, {
            property: `og:type`,
            content: `website`
        }), (0, y.jsx)(`meta`, {
            property: `og:site_name`,
            content: bi
        }), (0, y.jsx)(`meta`, {
            property: `og:title`,
            content: f.ogTitle
        }), (0, y.jsx)(`meta`, {
            property: `og:description`,
            content: f.ogDescription
        }), (0, y.jsx)(`meta`, {
            property: `og:url`,
            content: p
        }), (0, y.jsx)(`meta`, {
            property: `og:locale`,
            content: e
        }), (0, y.jsx)(`meta`, {
            property: `og:image`,
            content: m
        }), (0, y.jsx)(`meta`, {
            property: `og:image:width`,
            content: `1200`
        }), (0, y.jsx)(`meta`, {
            property: `og:image:height`,
            content: `630`
        }), (0, y.jsx)(`meta`, {
            property: `og:image:type`,
            content: `image/png`
        }), (0, y.jsx)(`meta`, {
            property: `og:image:alt`,
            content: f.ogTitle
        }), (0, y.jsx)(`meta`, {
            name: `twitter:card`,
            content: `summary_large_image`
        }), (0, y.jsx)(`meta`, {
            name: `twitter:title`,
            content: f.ogTitle
        }), (0, y.jsx)(`meta`, {
            name: `twitter:description`,
            content: f.ogDescription
        }), (0, y.jsx)(`meta`, {
            name: `twitter:image`,
            content: m
        }), (0, y.jsx)(`meta`, {
            name: `twitter:image:alt`,
            content: f.ogTitle
        }), (0, y.jsx)(`script`, {
            type: `application/ld+json`,
            children: JSON.stringify(h)
        }), g.length > 0 && (0, y.jsx)(`script`, {
            type: `application/ld+json`,
            children: JSON.stringify(_)
        })]
    })
}

function Cp(e) {
    let t = $n(),
        n = Zn();
    (0, b.useEffect)(() => {
        if (e !== `en` || n.pathname !== `/` || sessionStorage.getItem(`rankter.redirected`)) return;
        sessionStorage.setItem(`rankter.redirected`, `1`);
        let r = null;
        try {
            let e = localStorage.getItem(so);
            e && e !== `en` && (r = e)
        } catch {}
        if (!r) {
            let e = Li();
            e && e !== `en` && (r = e)
        }
        r && t(Ri(r), {
            replace: !0
        })
    }, [e, n.pathname, t])
}

function wp() {
    (0, b.useEffect)(() => {}, [])
}

function Tp({
    lang: e
}) {
    let {
        dict: t
    } = Vi();
    return Cp(e), wp(), (0, b.useEffect)(() => {
        H.getState().hydrate()
    }, []), (0, y.jsxs)(`div`, {
        className: `app`,
        children: [(0, y.jsx)(Sp, {
            lang: e
        }), (0, y.jsx)(To, {}), (0, y.jsxs)(`main`, {
            className: `container`,
            style: {
                flex: 1
            },
            children: [(0, y.jsx)(Eo, {
                slot: `top-banner`
            }), (0, y.jsxs)(`div`, {
                className: `studio`,
                children: [(0, y.jsxs)(`div`, {
                    className: `studio__clips`,
                    children: [(0, y.jsx)(Oo, {}), (0, y.jsx)(Ao, {}), (0, y.jsx)(Zl, {})]
                }), (0, y.jsx)(`div`, {
                    className: `studio__preview`,
                    children: (0, y.jsx)(Su, {})
                }), (0, y.jsxs)(`div`, {
                    className: `studio__style`,
                    children: [(0, y.jsx)(yp, {}), (0, y.jsx)(ru, {}), (0, y.jsx)(iu, {}), (0, y.jsx)(au, {}), (0, y.jsx)(su, {})]
                })]
            }), (0, y.jsx)(Eo, {
                slot: `below-studio`
            }), (0, y.jsx)(bp, {})]
        }), (0, y.jsx)(`footer`, {
            className: `footer`,
            children: (0, y.jsxs)(`div`, {
                className: `container footer__inner`,
                children: [(0, y.jsxs)(`nav`, {
                    className: `footer__links`,
                    "aria-label": `More`,
                    children: [Hi.map(t => (0, y.jsx)(Gr, {
                        to: Ri(e, t),
                        children: Wi(e, t).h1
                    }, t)), fa(e, `guides`) && (0, y.jsx)(Gr, {
                        to: Ri(e, `guides`),
                        children: la(`guides`, e).h1
                    })]
                }), (0, y.jsx)(Do, {
                    lang: e
                }), (0, y.jsx)(`span`, {
                    children: t.footer.privacy
                }), (0, y.jsxs)(`span`, {
                    children: [t.footer.madeWith, ` · © `, new Date().getFullYear(), ` rankter · `, t.footer.rights]
                })]
            })
        })]
    })
}

function Ep({
    lang: e
}) {
    return (0, y.jsx)(Bi, {
        lang: e,
        children: (0, y.jsx)(Tp, {
            lang: e
        })
    })
}
var Dp = (e, t, n, r, i) => ({
        src: `/guides/img/${e}.webp`,
        alt: t,
        width: n,
        height: r,
        caption: i
    }),
    Op = {
        en: {
            "ranking-video-maker": [{
                kind: `table`,
                heading: `What you control in the studio`,
                columns: [`Control`, `What it does`],
                rows: [
                    [`Rank badge`, `Sets each clip’s place in the list (#1 is the winner). Picking a rank swaps it with the clip that held it.`],
                    [`Play order`, `Sets when each clip appears. Drag cards to reorder, independently of rank.`],
                    [`Shuffle`, `Randomizes the play order while every clip keeps its rank, so you can reveal a ranking out of order.`],
                    [`Labels`, `One line of text per clip, shown next to its number when it plays.`],
                    [`Title`, `Up to 80 characters, nine display fonts, per-word highlight, stroke, size and color.`],
                    [`Caption list`, `Font, size, position, spacing, active color and automatic rainbow rank numbers.`],
                    [`Layout`, `Video height and position, background color and optional watermark text.`],
                    [`Cover`, `An image shown as the first or last frames, for 0.1–3 seconds.`],
                    [`Export`, `A vertical 1080×1920 MP4 at 30 fps, with or without the clips’ audio.`]
                ]
            }, {
                kind: `image`,
                ...Dp(`studio-overview`, `The rankter studio with five ranked clips, the live preview, and the export and title panels.`, 1200, 750, `The studio with a five-clip countdown loaded. The footage is abstract placeholder video.`)
            }, {
                kind: `prose`,
                heading: `Why a dedicated ranking tool beats a general editor`,
                paragraphs: [`In a general video editor, a countdown is built by hand: a text layer for every rank, keyframes for when each label appears, and re-timing everything whenever you change your mind about the order. rankter treats the ranking as data instead. Change a rank or drag a clip, and the numbered list, the reveal timing and the highlight all update on the next frame of the preview, which is drawn by the same code that renders the export.`]
            }],
            "tiktok-countdown-video-maker": [{
                kind: `steps`,
                heading: `Before you post to TikTok`,
                ordered: !0,
                items: [`Push the title below the feed tabs. Start the title with a blank line (press Enter first) so it clears the For You and Following tabs across the top.`, `Keep list labels to a few words so they stay left of the like, comment and share buttons.`, `Keep text out of the bottom of the frame, where TikTok shows your caption and sound name. The default layout already keeps a Top 5 list in the upper half.`, `Planning to add a TikTok sound? Turn on Remove audio before exporting so your clips’ audio doesn’t clash, or keep it and lower the original sound’s volume in TikTok’s editor.`, `Send the MP4 to your phone and upload it from the TikTok app, or upload it from a computer on TikTok’s website.`]
            }, {
                kind: `image`,
                ...Dp(`layout-zones-adjusted`, `A ranking video frame with approximate TikTok-style interface zones marked in pink; the title and list sit clear of them.`, 540, 960, `Title pushed below the top strip, list clear of the right-hand buttons, text out of the bottom band. The pink zones are approximate.`)
            }],
            "youtube-shorts-countdown-maker": [{
                kind: `prose`,
                heading: `Shorts-specific details`,
                paragraphs: [`YouTube treats vertical or square videos up to three minutes long as Shorts. rankter’s limit of about 60 seconds applies to each source clip, not to the finished video, so a Top 10 of 10-second clips (100 seconds) is still a Short.`, `In the Shorts player, the channel name, video title and subscribe button run along the bottom, and the like, comment and share buttons stack on the right. Keep your list in the upper half of the frame and your labels short. Shorts loop automatically, so a cover card on the last frame (Cover → Last frame) gives the loop a clean break before #5 comes round again.`, `The title you style in rankter is burned into the video. The title YouTube shows comes from the upload form, so write both: a punchy on-screen title, and a searchable one in YouTube.`]
            }, {
                kind: `table`,
                heading: `Example Shorts lengths`,
                columns: [`List`, `Each clip`, `Cover`, `Total`],
                rows: [
                    [`Top 5`, `6 s`, `0.5 s`, `30.5 s`],
                    [`Top 5`, `10 s`, `1 s`, `51 s`],
                    [`Top 10`, `5 s`, `0.5 s`, `50.5 s`],
                    [`Top 10`, `12 s`, `1 s`, `121 s`]
                ],
                note: `All are well inside the three-minute Shorts limit. The timing planner works out per-clip lengths for any target total.`
            }],
            "top-10-video-maker": [{
                kind: `prose`,
                heading: `Fitting ten labels on screen`,
                paragraphs: [`Each row of the list takes List size × 1.25 + Item spacing pixels. At the defaults (size 40, spacing 10) that’s 60 px per row. Starting 24% down the frame, ten rows reach about 54% of the height, while the video band starts at 38%. Rows 6–10 run over your footage. They stay readable thanks to the stroke, but they compete with the action.`, `Move the list up and make it a little smaller, and all ten rows fit between the title and the video: List position 11%, List size 34, Item spacing 8. If your title wraps onto two lines, move the list down to about 16% and set Video height to about 55% to make room.`]
            }, {
                kind: `gallery`,
                items: [Dp(`top10-default`, `A Top 10 frame with default list settings: the lower rows overlap the video.`, 540, 960, `Default list settings: rows 6–10 run over the footage.`), Dp(`top10-fitted`, `A Top 10 frame with adjusted list settings: all ten rows sit above the video.`, 540, 960, `Fitted: List position 11%, size 34, spacing 8. All ten rows sit above the video.`)]
            }, {
                kind: `prose`,
                heading: `Pacing ten clips`,
                paragraphs: [`Ten clips at 5 seconds each make a 50-second video, and at 8 seconds each, 80. Keep the lower ranks short and give the top three more time; the timing planner’s build-up option does exactly that while hitting your target total. Trim every clip to its planned length before importing, because the studio plays each clip in full.`]
            }],
            "reels-countdown-maker": [{
                kind: `steps`,
                heading: `Posting a ranking Reel`,
                ordered: !0,
                items: [`Add a cover card. Cover → First frame with a 0.5–1 second title image gives you a clean frame to choose as the Reel’s cover, so your grid shows the title instead of a random mid-clip frame.`, `Keep the title near the middle of that cover image, because your profile grid shows a cropped version of it.`, `Adding Instagram music? Export with Remove audio on, so your clips’ sound doesn’t fight the track.`, `Keep labels short and the list in the upper half, clear of the buttons on the right and the caption at the bottom.`, `Send the MP4 to your phone (AirDrop, Quick Share or any cloud drive) and post it from the Instagram app.`]
            }, {
                kind: `image`,
                ...Dp(`layout-centered`, `A ranking video frame with the footage band centered and the title and list above it.`, 540, 960, `A centered layout (Video height 50%, position 50%, list at 11%) leaves the bottom of the frame clear for Instagram’s caption.`)
            }],
            "how-to-make-a-top-5-video": [{
                kind: `table`,
                heading: `A worked example`,
                columns: [`Play position`, `Rank`, `Label`, `Clip length`],
                rows: [
                    [`1st`, `#5`, `Deep ocean`, `6 s`],
                    [`2nd`, `#4`, `Pixel life`, `6 s`],
                    [`3rd`, `#3`, `Sunset fade`, `6 s`],
                    [`4th`, `#2`, `Neon glow`, `6 s`],
                    [`5th`, `#1`, `Fractal zoom`, `6 s`]
                ],
                note: `Five placeholder clips trimmed to 6 seconds each, for a 30-second countdown. Title: “TOP 5 SCREENSAVER VIBES”, with SCREENSAVER highlighted.`
            }, {
                kind: `gallery`,
                heading: `What the finished video shows`,
                items: [Dp(`reveal-step-1`, `First clip: only the #5 label is visible.`, 540, 960, `0–6 s: #5 plays and its label appears.`), Dp(`reveal-step-3`, `Third clip: labels #5 to #3 are visible.`, 540, 960, `12–18 s: #3 is active; #4 and #5 stay on screen.`), Dp(`reveal-step-5`, `Last clip: all five labels are visible and #1 is highlighted.`, 540, 960, `24–30 s: #1 plays last with the full list showing.`)]
            }, {
                kind: `prose`,
                paragraphs: [`Every setting in this example is a studio default: an Anton title at 96 px with an 8 px black stroke, a Rubik list at 40 px starting 24% down, and the video filling the bottom 62% of the frame. A first Top 5 needs no styling at all. Add the clips, set the ranks, type the labels and a title, and export.`]
            }]
        }
    };

function kp({
    block: e
}) {
    switch (e.kind) {
        case `prose`:
            return (0, y.jsxs)(y.Fragment, {
                children: [e.heading && (0, y.jsx)(`h2`, {
                    children: e.heading
                }), e.paragraphs.map((e, t) => (0, y.jsx)(`p`, {
                    children: e
                }, t))]
            });
        case `steps`:
            return (0, y.jsxs)(y.Fragment, {
                children: [e.heading && (0, y.jsx)(`h2`, {
                    children: e.heading
                }), e.ordered ? (0, y.jsx)(`ol`, {
                    children: e.items.map((e, t) => (0, y.jsx)(`li`, {
                        children: e
                    }, t))
                }) : (0, y.jsx)(`ul`, {
                    children: e.items.map((e, t) => (0, y.jsx)(`li`, {
                        children: e
                    }, t))
                })]
            });
        case `table`:
            return (0, y.jsxs)(y.Fragment, {
                children: [e.heading && (0, y.jsx)(`h2`, {
                    children: e.heading
                }), (0, y.jsx)(`div`, {
                    className: `guide__tablewrap`,
                    children: (0, y.jsxs)(`table`, {
                        className: `guide__table`,
                        children: [(0, y.jsx)(`thead`, {
                            children: (0, y.jsx)(`tr`, {
                                children: e.columns.map((e, t) => (0, y.jsx)(`th`, {
                                    children: e
                                }, t))
                            })
                        }), (0, y.jsx)(`tbody`, {
                            children: e.rows.map((e, t) => (0, y.jsx)(`tr`, {
                                children: e.map((e, t) => (0, y.jsx)(`td`, {
                                    children: e
                                }, t))
                            }, t))
                        })]
                    })
                }), e.note && (0, y.jsx)(`p`, {
                    className: `guide__note`,
                    children: e.note
                })]
            });
        case `image`:
            return (0, y.jsxs)(`figure`, {
                className: `guide__figure${e.height>e.width?` guide__figure--portrait`:``}`,
                children: [(0, y.jsx)(`img`, {
                    src: e.src,
                    alt: e.alt,
                    width: e.width,
                    height: e.height,
                    loading: `lazy`,
                    decoding: `async`
                }), e.caption && (0, y.jsx)(`figcaption`, {
                    children: e.caption
                })]
            });
        case `gallery`:
            return (0, y.jsxs)(y.Fragment, {
                children: [e.heading && (0, y.jsx)(`h2`, {
                    children: e.heading
                }), (0, y.jsx)(`div`, {
                    className: `guide__gallery`,
                    children: e.items.map(e => (0, y.jsxs)(`figure`, {
                        className: `guide__figure`,
                        children: [(0, y.jsx)(`img`, {
                            src: e.src,
                            alt: e.alt,
                            width: e.width,
                            height: e.height,
                            loading: `lazy`,
                            decoding: `async`
                        }), e.caption && (0, y.jsx)(`figcaption`, {
                            children: e.caption
                        })]
                    }, e.src))
                })]
            });
        case `code`:
            return (0, y.jsxs)(y.Fragment, {
                children: [e.heading && (0, y.jsx)(`h2`, {
                    children: e.heading
                }), (0, y.jsx)(`pre`, {
                    className: `guide__code`,
                    children: (0, y.jsx)(`code`, {
                        children: e.code
                    })
                }), e.caption && (0, y.jsx)(`p`, {
                    className: `guide__note`,
                    children: e.caption
                })]
            });
        case `callout`:
            return (0, y.jsx)(`div`, {
                className: `guide__callout guide__callout--${e.tone}`,
                children: e.text
            });
        case `links`:
            return (0, y.jsxs)(y.Fragment, {
                children: [e.heading && (0, y.jsx)(`h2`, {
                    children: e.heading
                }), (0, y.jsx)(`ul`, {
                    children: e.items.map(e => (0, y.jsx)(`li`, {
                        children: (0, y.jsx)(`a`, {
                            href: e.href,
                            rel: `noopener`,
                            children: e.label
                        })
                    }, e.href))
                })]
            })
    }
}
var Ap = {
    "ranking-video-maker": [`guides/how-to-use-the-studio`, `guides/ranking-video-ideas`, `guides/ranking-video-fonts-and-titles`, `guides/video-export-troubleshooting`, `guides`],
    "how-to-make-a-top-5-video": [`guides/how-to-use-the-studio`, `guides/prepare-clips-for-a-ranking-video`, `guides/ranking-video-script-template`, `tools/ranking-video-timing-planner`],
    "top-10-video-maker": [`tools/ranking-video-timing-planner`, `guides/text-placement-safe-zones`, `guides/ranking-video-script-template`],
    "tiktok-countdown-video-maker": [`guides/text-placement-safe-zones`, `guides/ranking-video-fonts-and-titles`, `guides/ranking-video-ideas`],
    "youtube-shorts-countdown-maker": [`tools/ranking-video-timing-planner`, `guides/text-placement-safe-zones`, `guides/video-export-troubleshooting`],
    "reels-countdown-maker": [`guides/text-placement-safe-zones`, `guides/prepare-clips-for-a-ranking-video`, `guides/ranking-video-ideas`]
};

function jp({
    lang: e,
    slug: t
}) {
    let {
        dict: n
    } = Vi(), r = Wi(e, t), i = Ri(e), a = Hi.filter(e => e !== t), o = (Ap[t] ? ? []).filter(t => fa(e, t)), s = Op[e] ? .[t] ? ? [], c = () => {
        Fa(t), La(`content_studio_click`, {
            content_id: t,
            locale: e
        })
    }, l = r.faqs ? ? n.seo.faqs, u = {
        "@context": `https://schema.org`,
        "@type": `BreadcrumbList`,
        itemListElement: [{
            "@type": `ListItem`,
            position: 1,
            name: `rankter`,
            item: `${yi}${Ri(e)}`
        }, {
            "@type": `ListItem`,
            position: 2,
            name: r.h1,
            item: `${yi}${Ri(e,t)}`
        }]
    };
    return (0, y.jsxs)(`div`, {
        className: `app`,
        children: [(0, y.jsx)(Sp, {
            lang: e,
            path: t,
            title: r.title,
            description: r.description,
            faqs: r.faqs
        }), (0, y.jsx)(_i, {
            children: (0, y.jsx)(`script`, {
                type: `application/ld+json`,
                children: JSON.stringify(u)
            })
        }), (0, y.jsx)(`header`, {
            className: `header`,
            children: (0, y.jsxs)(`div`, {
                className: `container header__inner`,
                children: [(0, y.jsxs)(Gr, {
                    className: `brand`,
                    to: i,
                    children: [(0, y.jsxs)(`span`, {
                        className: `brand__logo`,
                        children: [`rank`, (0, y.jsx)(`span`, {
                            children: `ter`
                        })]
                    }), (0, y.jsx)(`span`, {
                        className: `brand__tag`,
                        children: n.header.tagline
                    })]
                }), (0, y.jsx)(lo, {}), (0, y.jsx)(`div`, {
                    className: `header__spacer`
                }), (0, y.jsx)(Gr, {
                    className: `btn btn--primary`,
                    to: i,
                    onClick: c,
                    children: n.landing.cta
                }), (0, y.jsx)(co, {})]
            })
        }), (0, y.jsxs)(`main`, {
            className: `container`,
            style: {
                flex: 1
            },
            children: [(0, y.jsx)(Eo, {
                slot: `top-banner`
            }), (0, y.jsxs)(`article`, {
                className: `landing guide`,
                children: [(0, y.jsx)(`h1`, {
                    children: r.h1
                }), (0, y.jsx)(`p`, {
                    className: `landing__lead`,
                    children: r.lead
                }), (0, y.jsx)(`p`, {
                    children: (0, y.jsxs)(Gr, {
                        className: `btn btn--primary`,
                        to: i,
                        onClick: c,
                        children: [n.landing.cta, ` →`]
                    })
                }), (0, y.jsx)(`p`, {
                    children: r.body
                }), r.body2 && (0, y.jsx)(`p`, {
                    children: r.body2
                }), s.map((e, t) => (0, y.jsx)(kp, {
                    block: e
                }, t)), (0, y.jsx)(`h2`, {
                    children: n.seo.howHeading
                }), (0, y.jsx)(`ol`, {
                    children: n.seo.steps.map((e, t) => (0, y.jsx)(`li`, {
                        children: e
                    }, t))
                }), (0, y.jsx)(Eo, {
                    slot: `in-content`
                }), (0, y.jsx)(`h2`, {
                    children: n.seo.faqHeading
                }), l.map((e, t) => (0, y.jsxs)(`div`, {
                    className: `faq__item`,
                    children: [(0, y.jsx)(`h3`, {
                        children: e.q
                    }), (0, y.jsx)(`p`, {
                        children: e.a
                    })]
                }, t)), (0, y.jsxs)(`nav`, {
                    className: `landing__links`,
                    "aria-label": `Related`,
                    children: [o.map(t => (0, y.jsx)(Gr, {
                        to: Ri(e, t),
                        children: la(t, e).h1
                    }, t)), a.map(t => (0, y.jsx)(Gr, {
                        to: Ri(e, t),
                        children: Wi(e, t).h1
                    }, t))]
                })]
            }), (0, y.jsx)(Eo, {
                slot: `below-studio`
            })]
        }), (0, y.jsx)(`footer`, {
            className: `footer`,
            children: (0, y.jsxs)(`div`, {
                className: `container footer__inner`,
                children: [(0, y.jsx)(Do, {
                    lang: e
                }), (0, y.jsx)(`span`, {
                    children: n.footer.privacy
                }), (0, y.jsxs)(`span`, {
                    children: [n.footer.madeWith, ` · © `, new Date().getFullYear(), ` rankter · `, n.footer.rights]
                })]
            })
        })]
    })
}

function Mp({
    lang: e,
    slug: t
}) {
    return (0, y.jsx)(Bi, {
        lang: e,
        children: (0, y.jsx)(jp, {
            lang: e,
            slug: t
        })
    })
}
var Np = 60,
    Pp = e => Math.round(e * 10) / 10;

function Fp(e, t, n, r) {
    let i = [],
        a = Pp(Math.max(0, t - n)),
        o = t => r !== `buildup` || e < 2 ? 1 : 1.15 - .3 * ((t - 1) / (e - 1)),
        s = Array.from({
            length: e
        }, (e, t) => o(t + 1)),
        c = s.reduce((e, t) => e + t, 0) || 1,
        l = s.map(e => Pp(a * e / c)),
        u = Pp(a - l.reduce((e, t) => e + t, 0));
    l.length && (l[0] = Pp(l[0] + u));
    let d = l.map((t, n) => ({
            rank: n + 1,
            reveal: e - n,
            seconds: t
        })),
        f = Pp(l.reduce((e, t) => e + t, 0));
    return n >= t && i.push(`The cover card is longer than the whole video — lower it or raise the target length.`), l.some(e => e > Np) && i.push(`Some clips exceed the ~${Np}s per-source-clip limit — split them, add more ranks, or lower the target length.`), l.some(e => e < 1) && i.push(`Some clips are under 1 second — raise the target length or use fewer ranks.`), {
        rows: d,
        clipTotal: f,
        grandTotal: Pp(f + n),
        warnings: i
    }
}
var Ip = (e, t, n) => Math.min(n, Math.max(t, e));

function Lp({
    studioHref: e,
    onStudioClick: t
}) {
    let [n, r] = (0, b.useState)(5), [i, a] = (0, b.useState)(30), [o, s] = (0, b.useState)(.5), [c, l] = (0, b.useState)(`equal`), [u, d] = (0, b.useState)(!1), f = (0, b.useMemo)(() => Fp(n, i, o, c), [n, i, o, c]), p = (e, t) => {
        r(e), a(t)
    };
    return (0, y.jsxs)(`div`, {
        className: `planner`,
        children: [(0, y.jsxs)(`div`, {
            className: `planner__controls`,
            children: [(0, y.jsxs)(`label`, {
                className: `planner__field`,
                children: [(0, y.jsx)(`span`, {
                    children: `Number of ranks`
                }), (0, y.jsx)(`input`, {
                    type: `number`,
                    min: 2,
                    max: 20,
                    value: n,
                    onChange: e => r(Ip(Math.round(+e.target.value || 0), 2, 20))
                })]
            }), (0, y.jsxs)(`label`, {
                className: `planner__field`,
                children: [(0, y.jsx)(`span`, {
                    children: `Target length (seconds)`
                }), (0, y.jsx)(`input`, {
                    type: `number`,
                    min: 5,
                    max: 180,
                    value: i,
                    onChange: e => a(Ip(+e.target.value || 0, 5, 180))
                })]
            }), (0, y.jsxs)(`label`, {
                className: `planner__field`,
                children: [(0, y.jsx)(`span`, {
                    children: `Cover card (seconds)`
                }), (0, y.jsx)(`input`, {
                    type: `number`,
                    min: 0,
                    max: 10,
                    step: .5,
                    value: o,
                    onChange: e => s(Ip(+e.target.value || 0, 0, 10))
                })]
            }), (0, y.jsxs)(`div`, {
                className: `planner__field`,
                children: [(0, y.jsx)(`span`, {
                    children: `Pacing`
                }), (0, y.jsxs)(`div`, {
                    className: `planner__modes`,
                    children: [(0, y.jsx)(`button`, {
                        type: `button`,
                        className: `btn btn--sm${c===`equal`?` btn--primary`:``}`,
                        "aria-pressed": c === `equal`,
                        onClick: () => l(`equal`),
                        children: `Equal`
                    }), (0, y.jsx)(`button`, {
                        type: `button`,
                        className: `btn btn--sm${c===`buildup`?` btn--primary`:``}`,
                        "aria-pressed": c === `buildup`,
                        onClick: () => l(`buildup`),
                        children: `Build-up to #1`
                    })]
                })]
            })]
        }), (0, y.jsxs)(`div`, {
            className: `planner__presets`,
            children: [(0, y.jsx)(`span`, {
                children: `Presets:`
            }), (0, y.jsx)(`button`, {
                type: `button`,
                className: `btn btn--sm`,
                onClick: () => p(5, 30),
                children: `Top 5 · 30s`
            }), (0, y.jsx)(`button`, {
                type: `button`,
                className: `btn btn--sm`,
                onClick: () => p(10, 60),
                children: `Top 10 · 60s`
            })]
        }), f.warnings.map((e, t) => (0, y.jsx)(`div`, {
            className: `guide__callout guide__callout--warning`,
            children: e
        }, t)), (0, y.jsx)(`div`, {
            className: `guide__tablewrap`,
            children: (0, y.jsxs)(`table`, {
                className: `guide__table`,
                children: [(0, y.jsx)(`thead`, {
                    children: (0, y.jsxs)(`tr`, {
                        children: [(0, y.jsx)(`th`, {
                            children: `Rank`
                        }), (0, y.jsx)(`th`, {
                            children: `Clip length`
                        }), (0, y.jsx)(`th`, {
                            children: `Reveal order (countdown)`
                        })]
                    })
                }), (0, y.jsx)(`tbody`, {
                    children: f.rows.map(e => (0, y.jsxs)(`tr`, {
                        children: [(0, y.jsxs)(`td`, {
                            children: [`#`, e.rank]
                        }), (0, y.jsxs)(`td`, {
                            children: [e.seconds, `s`]
                        }), (0, y.jsxs)(`td`, {
                            children: [e.reveal, ` of `, n]
                        })]
                    }, e.rank))
                }), (0, y.jsx)(`tfoot`, {
                    children: (0, y.jsxs)(`tr`, {
                        children: [(0, y.jsx)(`td`, {
                            children: `Total`
                        }), (0, y.jsxs)(`td`, {
                            children: [f.clipTotal, `s clips + `, o, `s cover`]
                        }), (0, y.jsxs)(`td`, {
                            children: [`= `, f.grandTotal, `s`]
                        })]
                    })
                })]
            })
        }), (0, y.jsx)(`p`, {
            className: `guide__note`,
            children: `These are planning choices, not an algorithmic “best length.” Trim each clip to its length before importing — the studio plays clips in full and has no trimming control.`
        }), (0, y.jsxs)(`div`, {
            className: `planner__actions`,
            children: [(0, y.jsx)(`button`, {
                type: `button`,
                className: `btn btn--sm`,
                onClick: async () => {
                    let e = [`Ranking video timing plan — Top ${n}, ${f.grandTotal}s total`, `Cover card: ${o}s`, ...f.rows.map(e => `#${e.rank} — ${e.seconds}s (reveal ${e.reveal} of ${n})`)].join(`
`);
                    try {
                        await navigator.clipboard.writeText(e), d(!0), setTimeout(() => d(!1), 2e3)
                    } catch {}
                },
                children: u ? `Copied ✓` : `Copy plan`
            }), (0, y.jsx)(Gr, {
                className: `btn btn--primary btn--sm`,
                to: e,
                onClick: t,
                children: `Build this ranking in the studio →`
            })]
        })]
    })
}

function Rp({
    lang: e,
    slug: t
}) {
    let {
        dict: n
    } = Vi(), r = oa[t], i = la(t, e), a = Ri(e), o = ca(t), s = r.type === `index`, c = r.type === `page`, l = s ? da(e) : [], u = () => {
        Fa(t), La(`content_studio_click`, {
            content_id: t,
            locale: e
        })
    }, d = {
        "@context": `https://schema.org`,
        "@type": `BreadcrumbList`,
        itemListElement: [{
            "@type": `ListItem`,
            position: 1,
            name: `rankter`,
            item: `${yi}${Ri(e)}`
        }, {
            "@type": `ListItem`,
            position: 2,
            name: i.h1,
            item: `${yi}${Ri(e,t)}`
        }]
    }, f = r.type === `guide` ? {
        "@context": `https://schema.org`,
        "@type": `Article`,
        headline: i.h1,
        description: i.description,
        inLanguage: e,
        datePublished: r.updated,
        dateModified: r.updated,
        author: {
            "@type": `Organization`,
            name: r.author
        },
        ...r.reviewer ? {
            reviewedBy: {
                "@type": `Organization`,
                name: r.reviewer
            }
        } : {},
        mainEntityOfPage: `${yi}${Ri(e,t)}`
    } : null;
    return (0, y.jsxs)(`div`, {
        className: `app`,
        children: [(0, y.jsx)(Sp, {
            lang: e,
            path: t,
            title: i.title,
            description: i.description,
            faqs: i.faqs ? ? [],
            availableLocales: o
        }), (0, y.jsxs)(_i, {
            children: [(0, y.jsx)(`script`, {
                type: `application/ld+json`,
                children: JSON.stringify(d)
            }), f && (0, y.jsx)(`script`, {
                type: `application/ld+json`,
                children: JSON.stringify(f)
            })]
        }), (0, y.jsx)(`header`, {
            className: `header`,
            children: (0, y.jsxs)(`div`, {
                className: `container header__inner`,
                children: [(0, y.jsxs)(Gr, {
                    className: `brand`,
                    to: a,
                    children: [(0, y.jsxs)(`span`, {
                        className: `brand__logo`,
                        children: [`rank`, (0, y.jsx)(`span`, {
                            children: `ter`
                        })]
                    }), (0, y.jsx)(`span`, {
                        className: `brand__tag`,
                        children: n.header.tagline
                    })]
                }), (0, y.jsx)(lo, {}), (0, y.jsx)(`div`, {
                    className: `header__spacer`
                }), (0, y.jsx)(Gr, {
                    className: `btn btn--primary`,
                    to: a,
                    onClick: u,
                    children: n.landing.cta
                }), (0, y.jsx)(co, {})]
            })
        }), (0, y.jsxs)(`main`, {
            className: `container`,
            style: {
                flex: 1
            },
            children: [!c && (0, y.jsx)(Eo, {
                slot: `top-banner`
            }), (0, y.jsxs)(`article`, {
                className: `landing guide`,
                children: [(0, y.jsx)(`h1`, {
                    children: i.h1
                }), (0, y.jsx)(`p`, {
                    className: `landing__lead`,
                    children: i.lead
                }), !c && (0, y.jsx)(`p`, {
                    children: (0, y.jsxs)(Gr, {
                        className: `btn btn--primary`,
                        to: a,
                        onClick: u,
                        children: [n.landing.cta, ` →`]
                    })
                }), i.blocks.map((e, t) => (0, y.jsx)(kp, {
                    block: e
                }, t)), t === `tools/ranking-video-timing-planner` && (0, y.jsx)(Lp, {
                    studioHref: a,
                    onStudioClick: u
                }), s && l.length > 0 && (0, y.jsx)(`ul`, {
                    className: `guide__list`,
                    children: l.map(({
                        slug: t,
                        content: n
                    }) => (0, y.jsxs)(`li`, {
                        children: [(0, y.jsx)(Gr, {
                            to: Ri(e, t),
                            children: n.h1
                        }), (0, y.jsx)(`span`, {
                            className: `guide__list-desc`,
                            children: n.description
                        })]
                    }, t))
                }), !c && (0, y.jsx)(Eo, {
                    slot: `in-content`
                }), i.faqs && i.faqs.length > 0 && (0, y.jsxs)(y.Fragment, {
                    children: [(0, y.jsx)(`h2`, {
                        children: n.seo.faqHeading
                    }), i.faqs.map((e, t) => (0, y.jsxs)(`div`, {
                        className: `faq__item`,
                        children: [(0, y.jsx)(`h3`, {
                            children: e.q
                        }), (0, y.jsx)(`p`, {
                            children: e.a
                        })]
                    }, t))]
                }), r.type === `guide` && (0, y.jsxs)(`p`, {
                    className: `guide__byline`,
                    children: [r.author, r.reviewer && r.reviewer !== r.author ? ` · Reviewed by ${r.reviewer}` : ``, ` · Updated `, r.updated]
                }), c && (0, y.jsxs)(`p`, {
                    className: `guide__byline`,
                    children: [`Last updated `, r.updated]
                }), i.related && i.related.length > 0 && (0, y.jsx)(`nav`, {
                    className: `landing__links`,
                    "aria-label": `Related`,
                    children: i.related.map(t => (0, y.jsx)(Gr, {
                        to: Ri(e, t.to),
                        children: t.label
                    }, t.to || `studio`))
                })]
            }), !c && (0, y.jsx)(Eo, {
                slot: `below-studio`
            })]
        }), (0, y.jsx)(`footer`, {
            className: `footer`,
            children: (0, y.jsxs)(`div`, {
                className: `container footer__inner`,
                children: [(0, y.jsx)(Do, {
                    lang: e
                }), (0, y.jsx)(`span`, {
                    children: n.footer.privacy
                }), (0, y.jsxs)(`span`, {
                    children: [n.footer.madeWith, ` · © `, new Date().getFullYear(), ` rankter · `, n.footer.rights]
                })]
            })
        })]
    })
}

function zp({
    lang: e,
    slug: t
}) {
    return (0, y.jsx)(Bi, {
        lang: e,
        children: (0, y.jsx)(Rp, {
            lang: e,
            slug: t
        })
    })
}
vi({
    routes: [...wi.map(e => ({
        path: e === `en` ? `/` : `/${e}`,
        element: (0, y.jsx)(Ep, {
            lang: e
        }),
        entry: `src/pages/StudioPage.tsx`
    })), ...wi.flatMap(e => Hi.map(t => ({
        path: e === `en` ? `/${t}` : `/${e}/${t}`,
        element: (0, y.jsx)(Mp, {
            lang: e,
            slug: t
        }),
        entry: `src/pages/LandingPage.tsx`
    }))), ...ua().map(({
        slug: e,
        lang: t
    }) => ({
        path: t === `en` ? `/${e}` : `/${t}/${e}`,
        element: (0, y.jsx)(zp, {
            lang: t,
            slug: e
        }),
        entry: `src/pages/GuidePage.tsx`
    })), {
        path: `*`,
        element: (0, y.jsx)(Ep, {
            lang: `en`
        }),
        entry: `src/pages/StudioPage.tsx`
    }]
});
export {
    o as n, Ne as t
};