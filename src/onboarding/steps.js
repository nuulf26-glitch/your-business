// Targets are stable hooks on the real controls. Each row contains English and Arabic copy.
const step = (id, path, target, enTitle, arTitle, en, ar) => ({
  id, path, targets: target.split('|'), title: { en: enTitle, ar: arTitle }, body: { en, ar },
});
const editor = (...args) => step(args[0], '/editor', ...args.slice(1));
const dashboard = (...args) => step(args[0], '/dashboard', ...args.slice(1));

const overview = dashboard('overview', '.dashboard-main h1', 'Your dashboard', 'لوحة التحكم', 'Check your website status and recent business activity here.', 'تابع حالة موقعك وآخر نشاطات نشاطك التجاري هنا.');
const create = dashboard('create', '[data-guide-nav="/create-website"]', 'Create your website', 'أنشئ موقعك', 'Open Create website to enter your business basics and choose your CYB address.', 'افتح «إنشاء موقع» لإدخال بيانات نشاطك واختيار عنوان موقعك على CYB.');
const basics = step('basics', '/create-website', '.wizard-card', 'Business basics', 'البيانات الأساسية', 'Choose your business type, enter your name and description, then save your website address.', 'اختر نوع نشاطك وأدخل اسمه ووصفه، ثم احفظ عنوان موقعك.');
const openEditor = dashboard('open-editor', '[data-guide-nav="/editor"]', 'Open the website editor', 'افتح محرّر الموقع', 'Use the editor to build a draft or continue working on your existing website.', 'استخدم المحرّر لإنشاء مسودة أو متابعة العمل على موقعك الحالي.');
const ai = editor('ai', '[data-guide="ai-open"]', 'Start with AI', 'ابدأ باستخدام الذكاء الاصطناعي', 'Open Design with AI to see the guided creation and complete prompt options.', 'افتح «التصميم بالذكاء الاصطناعي» للاختيار بين الإنشاء الموجّه وكتابة وصف كامل.');
const method = editor('method', '.guided-mode|[data-guide="direct-form"]|[data-guide="ai-open"]', 'Choose how to create', 'اختر طريقة الإنشاء', 'Guided creation saves your progress as you enter details. A complete prompt lets you describe the whole website in one go.', 'يحفظ الإنشاء الموجّه تقدّمك أثناء إدخال التفاصيل. ويمكنك اختيار كتابة وصف كامل للموقع دفعة واحدة.');
const brief = editor('brief', '[data-guide="intake-basics"]|.guided-progress|[data-guide="ai-open"]', 'Describe your business', 'صِف نشاطك التجاري', 'In Guided creation, select your business type and describe what you offer. You can leave optional fields blank and add them later.', 'في الإنشاء الموجّه، اختر نوع نشاطك وصِف ما تقدّمه. يمكنك ترك الحقول الاختيارية فارغة وإكمالها لاحقًا.');
const offerings = editor('intake-offerings', '[data-guide="intake-offerings"]|.guided-progress|[data-guide="ai-open"]', 'Add what you offer', 'أضف ما تقدّمه', 'Open the offerings step. Add relevant listings now or continue and add them from your workspace later.', 'افتح خطوة العروض. أضف العناصر المناسبة الآن أو تابع وأضفها لاحقًا من مساحة العمل.');
const brand = editor('brand', '[data-guide="intake-brand"]|.guided-progress|[data-guide="ai-open"]', 'Brand and design', 'الهوية والتصميم', 'In the design step, upload a logo or homepage image and choose colors, fonts, and website language. These choices can be changed later.', 'في خطوة التصميم، ارفع شعارًا أو صورة للصفحة الرئيسية واختر الألوان والخطوط ولغة الموقع. يمكنك تعديل هذه الخيارات لاحقًا.');
const generate = editor('generate', '[data-guide="intake-review"]|.guided-progress|[data-guide="direct-form"]|[data-guide="ai-open"]', 'Review and generate', 'راجع الموقع وأنشئه', 'Review your brief and confirm it before generating. If you chose a complete prompt, review it before submitting. Generation can use AI credits.', 'راجع موجزك وأكّده قبل الإنشاء. إذا اخترت كتابة وصف كامل، فراجعه قبل إرساله. قد يستخدم الإنشاء رصيد الذكاء الاصطناعي.');
const apply = editor('apply', '[data-guide="ai-result"]|[data-guide="editor-canvas"]', 'Review your draft', 'راجع المسودة', 'When generation finishes, review the result and choose to apply it. Continue editing the draft in the website editor.', 'بعد اكتمال الإنشاء، راجع النتيجة واختر تطبيقها. ثم تابع تعديل المسودة في محرّر الموقع.');
const content = editor('content', '[data-guide="editor-canvas"]|[data-guide="mobile-canvas"]', 'Edit text and images', 'عدّل النصوص والصور', 'Select a section on the canvas. Use its properties to edit headings and text, or replace and upload images. On a small screen, use Edit selected.', 'اختر قسمًا في معاينة الموقع، ثم استخدم خصائصه لتعديل العناوين والنصوص أو رفع الصور واستبدالها. على الشاشة الصغيرة، اختر «تعديل العنصر المحدد».');
const design = editor('design', '[data-guide="editor-design"]|.editor-more-tools > summary|[data-guide="mobile-tools"]', 'Set fonts and colors', 'اضبط الخطوط والألوان', 'Open Brand & design to upload a logo and change the site fonts and colors. In Simple mode, look under More tools.', 'افتح «الهوية والتصميم» لرفع شعار وتغيير الخطوط والألوان. في الوضع البسيط، ستجده ضمن «المزيد من الأدوات».');
const sections = editor('sections', '[data-guide="editor-sections"]|[data-guide="mobile-tools"]', 'Manage sections', 'أدر أقسام الموقع', 'Use Add section to insert a supported section. Select an existing section to edit or remove it using the editor controls.', 'استخدم «إضافة قسم» لإدراج قسم متاح. حدّد قسمًا موجودًا لتعديله أو حذفه باستخدام أدوات المحرّر.');
const pages = editor('pages', '[data-guide="editor-pages"]|[data-guide="mobile-tools"]', 'Pages and menus', 'الصفحات والقوائم', 'Open Pages to add, rename, or organize pages. Use Navigation menu below the page settings to change the links visitors see.', 'افتح «الصفحات» لإضافة الصفحات أو إعادة تسميتها أو ترتيبها. استخدم «قائمة التنقّل» أسفل إعدادات الصفحة لتعديل الروابط التي يراها الزوّار.');
const editAi = editor('edit-ai', '[data-guide="ai-edit"]|[data-guide="ai-open"]', 'Edit with AI', 'عدّل باستخدام الذكاء الاصطناعي', 'In Design with AI, choose Edit and describe a change. Review the proposal before applying it. AI edits may use credits.', 'في نافذة «التصميم بالذكاء الاصطناعي»، اختر «تعديل» وصِف التغيير. راجع الاقتراح قبل تطبيقه. قد يستخدم التعديل جزءًا من رصيدك.');
const history = editor('history', '.history-controls', 'Undo and redo', 'التراجع وإعادة التطبيق', 'Use the history arrows to undo a recent change or redo it.', 'استخدم سهمَي السجل للتراجع عن تعديل حديث أو إعادة تطبيقه.');
const save = editor('save', '[data-guide="save"]', 'Save your draft', 'احفظ المسودة', 'Save Draft keeps your changes in the editor. Visitors see the last version you published.', 'يحفظ «حفظ المسودة» تغييراتك في المحرّر. يرى الزوّار آخر نسخة نشرتها.');
const preview = editor('preview', '[data-guide="preview-close"]|[data-guide="preview-open"]', 'Preview your website', 'عاين موقعك', 'Check Desktop, Tablet, and Mobile sizes in the toolbar. Open Preview Website to review the draft as a visitor.', 'جرّب أحجام سطح المكتب والجهاز اللوحي والهاتف في شريط الأدوات. افتح «معاينة الموقع» لتراجع المسودة كما يراها الزائر.');
const publish = editor('publish', '[data-guide="publish"]', 'Publish your website', 'انشر موقعك', 'Review your draft, then choose Publish and confirm when you are ready for visitors. Publish again to make later changes live.', 'راجع مسودتك، ثم اختر «نشر» وأكّد عندما يصبح الموقع جاهزًا للزوّار. أعد النشر لإتاحة التعديلات اللاحقة.');
const info = step('info', '/settings', '.settings-form', 'Business information', 'بيانات النشاط', 'Check your business name, contact email, phone, and currency, then save. Set your description and address in Create website.', 'تحقّق من اسم النشاط والبريد ورقم الهاتف والعملة، ثم احفظ. اكتب وصف النشاط وحدّد عنوان الموقع في «إنشاء موقع».');
const products = step('products', '/products', '[data-guide="product-form"]|.products-header', 'Products and inventory', 'المنتجات والمخزون', 'Add a product with a name, description, photos, price, stock, and category. Add variants where needed. Use the product list to edit or remove listings.', 'أضف اسم المنتج ووصفه وصوره وسعره ومخزونه وفئته. أضف خيارات المنتج عند الحاجة. استخدم قائمة المنتجات للتعديل أو الحذف.');
const orders = step('orders', '/orders', '.orders-page h1|main h1', 'Orders', 'الطلبات', 'Open an order to review payment, update fulfillment, and follow delivery status.', 'افتح طلبًا لمراجعة الدفع وتحديث التجهيز ومتابعة حالة التوصيل.');
const payments = step('payments', '/settings', '#payment-providers-title', 'Customer payments', 'مدفوعات العملاء', 'Review your available providers and manual options. Cash on delivery is collected at delivery. Confirm transfers in your bank and links in your provider account. Use the provider settings for eligible connections.', 'راجع مزوّدي الدفع والخيارات اليدوية المتاحة. تُحصّل مبالغ الدفع عند الاستلام عند التوصيل. تحقّق من الحوالات في مصرفك ومن الروابط في حساب المزوّد. استخدم إعدادات المزوّد لربط الحسابات المؤهلة.');
const shipping = step('shipping', '/shipping', '[data-guide="shipping-settings"]', 'Delivery and pickup', 'التوصيل والاستلام', 'Open commerce settings to set shipping locations, rates, and pickup. Use Shipping & deliveries to see fulfillment and tracking.', 'افتح إعدادات التجارة لتحديد مناطق الشحن وأسعاره وخيارات الاستلام. تابع التجهيز والتتبّع من «الشحن والتوصيل».');
const address = step('address', '/store-setup', '[data-guide="website-address"]|.store-setup-page h1', 'Website address', 'عنوان الموقع', 'Choose the public address for your CYB storefront. Check the address and review the draft in the editor before publishing.', 'اختر العنوان العام لمتجرك على CYB. تحقّق من العنوان وراجع المسودة في المحرّر قبل النشر.');
const subscription = dashboard('subscription', '[data-guide="subscription"]', 'CYB subscription', 'اشتراك CYB', 'Manage your CYB plan and renewal here. Configure how your customers pay from Merchant payments in Settings.', 'أدر خطة CYB وتجديدها هنا. اضبط طريقة دفع عملائك من «مدفوعات التاجر» في الإعدادات.');
const help = dashboard('help', '[data-guide="help"]', 'Help & Getting Started', 'المساعدة والبدء', 'Return here to resume setup or open a guide for a specific feature.', 'عُد إلى هنا لمتابعة الإعداد أو فتح دليل لميزة معيّنة.');
const analytics = dashboard('analytics', '[data-guide-nav="/analytics"]', 'Analytics', 'التحليلات', 'Review recorded website and business activity to see how your business is doing.', 'راجع نشاط الموقع والأعمال المسجّل لتتابع أداء نشاطك.');
const crm = dashboard('crm', '[data-guide-nav="/crm"]', 'Customers and CRM', 'العملاء وإدارة العلاقات', 'Use CRM to manage inquiries and customer relationships.', 'استخدم إدارة علاقات العملاء لمتابعة الاستفسارات والتواصل مع العملاء.');
const customers = dashboard('customers', '[data-guide-nav="/customers"]', 'Customers', 'العملاء', 'Open Customers to review contact details and order history.', 'افتح «العملاء» لمراجعة بيانات التواصل وسجلّ الطلبات.');
const hours = step('hours', '/business', '[data-guide="business-hours"]', 'Operating hours', 'ساعات العمل', 'Open Hours to set your time zone and opening times. Save the schedule so it can be used for customer availability.', 'افتح «الساعات» لضبط المنطقة الزمنية ومواعيد العمل. احفظ الجدول لاستخدامه عند عرض المواعيد المتاحة للعملاء.');
const bookings = step('bookings', '/business', '[data-guide="business-appointments"]|[data-guide="business-reservations"]', 'Bookings', 'الحجوزات', 'Open Appointments or Reservations to review bookings, change their time or status, and cancel when needed.', 'افتح «المواعيد» أو «الحجوزات» لمراجعتها أو تغيير وقتها أو حالتها أو إلغائها عند الحاجة.');

export function getGuides(category, direct = false) {
  const store = category === 'store';
  const bookable = ['salon', 'services', 'restaurant'].includes(category);
  const listing = {
    salon: ['services', 'Services', 'الخدمات', 'Add services with prices and durations. Assign staff and set availability before taking appointments.', 'أضف الخدمات مع أسعارها ومددها. عيّن الموظفين وحدّد أوقات التوفّر قبل استقبال المواعيد.'],
    services: ['services', 'Services', 'الخدمات', 'Add services with prices and durations, and configure staff availability.', 'أضف الخدمات مع أسعارها ومددها، واضبط أوقات توفّر الموظفين.'],
    restaurant: ['menu', 'Restaurant menu', 'قائمة المطعم', 'Add menu items and prices. Use Tables to configure seating, or Pickup orders to manage supported takeaway orders.', 'أضف أصناف القائمة وأسعارها. استخدم «الطاولات» لإعداد أماكن الجلوس أو «طلبات الاستلام» لإدارة طلبات السفري المتاحة.'],
    portfolio: ['projects', 'Portfolio projects', 'أعمال المعرض', 'Add projects and images to your portfolio. Review contact form submissions in Inquiries.', 'أضف مشاريع وصورًا إلى معرض أعمالك. راجع رسائل نموذج التواصل في «الاستفسارات».'],
    general: ['inquiries', 'Customer inquiries', 'استفسارات العملاء', 'Use the Inquiries tab to review messages from your website contact forms.', 'استخدم تبويب «الاستفسارات» لمراجعة رسائل نماذج التواصل على موقعك.'],
  }[category];
  const catalog = listing && step('catalog', '/business', `[data-guide="business-${listing[0]}"]`, ...listing.slice(1));
  const guidedSteps = direct ? [] : [brief, offerings, brand];
  return {
    dashboard: [overview, create, openEditor, ...(store ? [products, orders, customers] : []), ...(catalog ? [catalog] : []), ...(bookable ? [bookings] : []), crm, analytics, info, subscription, help],
    setup: [info, create, basics, openEditor, ai, method, ...guidedSteps, generate, apply, ...(store ? [products, payments, shipping, orders] : []), ...(catalog ? [catalog] : []), ...(bookable ? [hours, bookings] : []), address, preview, publish],
    creation: [create, basics, openEditor, ai, method, ...guidedSteps, generate, apply],
    editor: [content, design, sections, pages, editAi, history, save, preview, publish],
    ...(store ? { products: [products], payments: [payments, subscription], orders: [orders, shipping] } : {}),
    ...(bookable ? { bookings: [catalog, hours, bookings] } : {}),
    publishing: [address, save, preview, publish],
  };
}

export function checklist(category) {
  const listing = { salon: 'services', services: 'services', restaurant: 'menu', portfolio: 'projects' }[category];
  const store = category === 'store';
  const task = (id, path, required, en, ar) => ({ id, path, required, title: { en, ar } });
  return [
    task('info', '/settings', true, 'Complete business information', 'أكمل بيانات النشاط'),
    task('branding', '/editor?guideTarget=design', false, 'Upload branding', 'ارفع شعارك'),
    task('website', '/create-website', true, 'Create your website', 'أنشئ موقعك'),
    task('offerings', store ? '/products' : listing ? `/business?module=${listing}` : null, true, 'Add products, services, or projects', 'أضف المنتجات أو الخدمات أو المشاريع'),
    task('payments', store ? '/settings#payment-providers-title' : null, false, 'Set up customer payments', 'أعدّ مدفوعات العملاء'),
    task('shipping', store ? '/shipping#commerce-settings-title' : null, false, 'Set up delivery or pickup', 'أعدّ التوصيل أو الاستلام'),
    task('bookings', ['salon','services','restaurant'].includes(category) ? '/business?module=hours' : null, false, 'Set up bookings', 'أعدّ الحجوزات'),
    task('preview', '/editor', true, 'Preview your website', 'عاين موقعك'),
    task('publish', '/editor', true, 'Publish your website', 'انشر موقعك'),
  ];
}
