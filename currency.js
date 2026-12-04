/* Default product prices are presented in the brand's home currency. Keep the app's existing number formatting/rounding behavior while mapping its legacy USD default to PKR. */
(() => {
  const NativeNumberFormat = Intl.NumberFormat;
  Intl.NumberFormat = new Proxy(NativeNumberFormat, {
    construct(formatter, args) {
      const [locale, options = {}] = args;
      if (options.style === 'currency' && (!options.currency || options.currency === 'USD')) {
        return Reflect.construct(formatter, [locale || 'en-PK', { ...options, currency: 'PKR' }], formatter);
      }
      return Reflect.construct(formatter, args, formatter);
    },
    apply(formatter, thisArg, args) {
      const [locale, options = {}] = args;
      if (options.style === 'currency' && (!options.currency || options.currency === 'USD')) {
        return Reflect.apply(formatter, thisArg, [locale || 'en-PK', { ...options, currency: 'PKR' }]);
      }
      return Reflect.apply(formatter, thisArg, args);
    }
  });
})();
