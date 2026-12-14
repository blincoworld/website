// Repeated calls to action return the visitor to the guide form and put the cursor in the first field.
for (const link of document.querySelectorAll('a[href="#guide"]')) {
  link.addEventListener('click', event => {
    event.preventDefault();
    const form = document.querySelector('#guide');
    form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    form.elements.firstName.focus({ preventScroll: true });
  });
}
