import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlertCircle,
  ArrowLeft,
  Bold,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Columns2,
  Edit3,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Italic,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  MousePointerClick,
  PenTool,
  Plus,
  Quote,
  Redo2,
  Save,
  Search,
  Send,
  ShoppingBag,
  Star,
  Table as TableIcon,
  Tag,
  Trash2,
  Undo2,
  Upload,
  User,
  Video,
  X,
} from 'lucide-react';
import type { BlogArticle } from './SitePages';
import type { Product } from '../data/products';
import { formatStorePrice } from '../data/products';
import { uploadProductImage } from '../lib/supabaseService';
import {
  type BlogStatus,
  computeBlogSeoScore,
  escapeHtml,
  estimateReadTime,
  extractParagraphsFromHtml,
  formatPktDisplayDate,
  getNowPktInputValue,
  isSafeUrl,
  paragraphsToEditorHtml,
  pktInputToIso,
  sanitizeBlogHtml,
  slugifyBlogTitle,
  toPktInputValue,
} from '../lib/blogSanitize';

export interface AdminBlogCategoryOption {
  id: string;
  name: string;
}

interface AdminBlogManagerProps {
  blogs: BlogArticle[];
  categories: AdminBlogCategoryOption[];
  catalog: Product[];
  authToken: string | null;
  currency?: 'PKR' | 'USD' | 'AED';
  defaultAuthor?: string;
  onSaveBlog: (
    post: BlogArticle,
    isEditing: boolean
  ) => Promise<{ ok: boolean; error?: string; warning?: string; blog?: BlogArticle }>;
  onDeleteBlog: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onNotify: (msg: string) => void;
}

const FEATURE_PAGE_OPTIONS = [
  { key: 'home', label: 'Home Page' },
  { key: 'blog', label: 'Blog Page' },
  { key: 'shop', label: 'Shop Page' },
  { key: 'all', label: 'All Pages' },
];

const DISPLAY_PAGE_OPTIONS = [
  { value: 'everywhere', label: 'Everywhere / Default' },
  { value: 'home', label: 'Home Page' },
  { value: 'blog', label: 'Blog Page' },
  { value: 'shop', label: 'Shop Page' },
];

const DISPLAY_SECTION_OPTIONS = [
  { value: 'any', label: 'Any / Default' },
  { value: 'featured_hero', label: 'Featured Hero' },
  { value: 'latest_posts', label: 'Latest Posts' },
  { value: 'hakeem_corner', label: "Hakeem's Corner" },
  { value: 'related_articles', label: 'Related Articles' },
];

interface EditorFormState {
  id: string | null;
  title: string;
  excerpt: string;
  author: string;
  scheduledAtInput: string;
  category: string;
  status: BlogStatus;
  coverImage: string;
  slug: string;
  slugEditedManually: boolean;
  seoKeywords: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  robotsMeta: string;
  ogImage: string;
  displayPage: string;
  displaySection: string;
  featureOn: string[];
  showInRelated: boolean;
  isFeatured: boolean;
  relatedProductId: string;
  contentHtml: string;
}

function makeEmptyForm(defaultCategory: string, defaultAuthor: string): EditorFormState {
  return {
    id: null,
    title: '',
    excerpt: '',
    author: defaultAuthor || 'Karar Matab Editorial',
    scheduledAtInput: getNowPktInputValue(),
    category: defaultCategory || '',
    status: 'draft',
    coverImage: '',
    slug: '',
    slugEditedManually: false,
    seoKeywords: '',
    tags: '',
    metaTitle: '',
    metaDescription: '',
    canonicalUrl: '',
    robotsMeta: 'index, follow',
    ogImage: '',
    displayPage: 'everywhere',
    displaySection: 'any',
    featureOn: [],
    showInRelated: true,
    isFeatured: false,
    relatedProductId: '',
    contentHtml: '',
  };
}

function blogToForm(post: BlogArticle, defaultCategory: string): EditorFormState {
  const html =
    post.contentHtml && post.contentHtml.trim()
      ? sanitizeBlogHtml(post.contentHtml)
      : paragraphsToEditorHtml(post.content);
  return {
    id: post.id,
    title: post.title || '',
    excerpt: post.excerpt || post.summary || '',
    author: post.author || 'Karar Matab Editorial',
    scheduledAtInput: toPktInputValue(post.scheduledAt || post.createdAt),
    category: post.category || defaultCategory || '',
    status:
      post.status === 'draft' || post.status === 'scheduled' ? post.status : 'published',
    coverImage: post.coverImage || '',
    slug: post.slug || slugifyBlogTitle(post.title || ''),
    slugEditedManually: Boolean(post.slug),
    seoKeywords: post.seoKeywords || '',
    tags: post.tags || '',
    metaTitle: post.metaTitle || '',
    metaDescription: post.metaDescription || '',
    canonicalUrl: post.canonicalUrl || '',
    robotsMeta: post.robotsMeta || 'index, follow',
    ogImage: post.ogImage || '',
    displayPage: post.displayPage || 'everywhere',
    displaySection: post.displaySection || 'any',
    featureOn: Array.isArray(post.featureOn) ? post.featureOn : [],
    showInRelated: post.showInRelated !== false,
    isFeatured: Boolean(post.isFeatured),
    relatedProductId: post.relatedProductId || '',
    contentHtml: html,
  };
}

export function AdminBlogManager({
  blogs,
  categories,
  catalog,
  authToken,
  currency = 'PKR',
  defaultAuthor = 'Karar Matab Editorial',
  onSaveBlog,
  onDeleteBlog,
  onNotify,
}: AdminBlogManagerProps) {
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [listSearch, setListSearch] = useState('');
  const [listStatusFilter, setListStatusFilter] = useState<'all' | BlogStatus>('all');
  const [confirmDeletePost, setConfirmDeletePost] = useState<BlogArticle | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const defaultCatName = categories[0]?.name || '';
  const [form, setForm] = useState<EditorFormState>(() =>
    makeEmptyForm(defaultCatName, defaultAuthor)
  );
  const [showAdvancedSeo, setShowAdvancedSeo] = useState(false);
  const [showLayoutDropdown, setShowLayoutDropdown] = useState(false);
  const [showHtmlSource, setShowHtmlSource] = useState(false);
  const [isFullscreenEditor, setIsFullscreenEditor] = useState(false);
  const [headingLevel, setHeadingLevel] = useState<'P' | 'H1' | 'H2' | 'H3'>('H1');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingStatus, setSavingStatus] = useState<null | 'draft' | 'publish'>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);

  // Modals inside editor
  const [showButtonModal, setShowButtonModal] = useState(false);
  const [btnLabel, setBtnLabel] = useState('Shop Remedy Now');
  const [btnUrl, setBtnUrl] = useState('#page/shop');
  const [showProductModal, setShowProductModal] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);
  const [inlineImgUrl, setInlineImgUrl] = useState('');
  const [inlineImgAlt, setInlineImgAlt] = useState('');
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');

  const editorRef = useRef<HTMLDivElement | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const inlineImgInputRef = useRef<HTMLInputElement | null>(null);

  // Sync contentEditable DOM when switching posts or leaving source mode
  useEffect(() => {
    if (mode === 'form' && !showHtmlSource && editorRef.current) {
      const safe = sanitizeBlogHtml(form.contentHtml);
      if (editorRef.current.innerHTML !== safe) {
        editorRef.current.innerHTML = safe;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, form.id, showHtmlSource]);

  const categoryOptions = useMemo(() => {
    const names = new Set<string>();
    for (const c of categories) {
      if (c.name && c.name.trim()) names.add(c.name.trim());
    }
    if (form.category && form.category.trim()) names.add(form.category.trim());
    return Array.from(names);
  }, [categories, form.category]);

  const counts = useMemo(() => {
    const published = blogs.filter(
      (b) => !b.status || b.status === 'published'
    ).length;
    const scheduled = blogs.filter((b) => b.status === 'scheduled').length;
    const draft = blogs.filter((b) => b.status === 'draft').length;
    return { total: blogs.length, published, scheduled, draft };
  }, [blogs]);

  const filteredList = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return [...blogs]
      .sort((a, b) => {
        const feat = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
        if (feat !== 0) return feat;
        const aMs = Date.parse(a.updatedAt || a.createdAt || '') || 0;
        const bMs = Date.parse(b.updatedAt || b.createdAt || '') || 0;
        return bMs - aMs;
      })
      .filter((b) => {
        const st: BlogStatus =
          b.status === 'draft' || b.status === 'scheduled' ? b.status : 'published';
        if (listStatusFilter !== 'all' && st !== listStatusFilter) return false;
        if (!q) return true;
        return (
          b.title.toLowerCase().includes(q) ||
          (b.category || '').toLowerCase().includes(q) ||
          (b.slug || '').toLowerCase().includes(q) ||
          (b.author || '').toLowerCase().includes(q)
        );
      });
  }, [blogs, listSearch, listStatusFilter]);

  const seoScore = useMemo(
    () =>
      computeBlogSeoScore({
        title: form.title,
        excerpt: form.excerpt,
        slug: form.slug,
        keywords: form.seoKeywords,
        tags: form.tags,
        metaTitle: form.metaTitle,
        metaDescription: form.metaDescription,
        coverImage: form.coverImage,
      }),
    [form]
  );

  const duplicateSlugPost = useMemo(() => {
    const normalized = slugifyBlogTitle(form.slug);
    if (!normalized) return null;
    return (
      blogs.find(
        (b) =>
          b.id !== form.id &&
          slugifyBlogTitle(b.slug || b.title || '') === normalized
      ) || null
    );
  }, [blogs, form.slug, form.id]);

  const openNewPost = () => {
    setForm(makeEmptyForm(defaultCatName, defaultAuthor));
    setShowHtmlSource(false);
    setShowAdvancedSeo(false);
    setFeedback(null);
    setMode('form');
  };

  const openEditPost = (post: BlogArticle) => {
    setForm(blogToForm(post, defaultCatName));
    setShowHtmlSource(false);
    setShowAdvancedSeo(false);
    setFeedback(null);
    setMode('form');
  };

  const syncEditorToState = () => {
    if (editorRef.current) {
      setForm((prev) => ({ ...prev, contentHtml: editorRef.current?.innerHTML || '' }));
    }
  };

  const execCmd = (command: string, value?: string) => {
    if (showHtmlSource) return;
    editorRef.current?.focus();
    try {
      document.execCommand(command, false, value);
    } catch {}
    syncEditorToState();
  };

  const applyHeadingBlock = (level: 'P' | 'H1' | 'H2' | 'H3') => {
    setHeadingLevel(level);
    execCmd('formatBlock', level === 'P' ? 'p' : level.toLowerCase());
  };

  const insertHtmlSnippet = (snippet: string) => {
    const safeSnippet = sanitizeBlogHtml(snippet);
    if (showHtmlSource) {
      setForm((prev) => ({
        ...prev,
        contentHtml: `${prev.contentHtml}\n${safeSnippet}`.trim(),
      }));
      return;
    }
    if (!editorRef.current) {
      setForm((prev) => ({
        ...prev,
        contentHtml: `${prev.contentHtml}\n${safeSnippet}`.trim(),
      }));
      return;
    }
    editorRef.current.focus();
    let inserted = false;
    try {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editorRef.current.contains(sel.anchorNode)) {
        inserted = document.execCommand('insertHTML', false, safeSnippet);
      }
    } catch {}
    if (!inserted) {
      editorRef.current.innerHTML = `${editorRef.current.innerHTML}\n${safeSnippet}`;
    }
    syncEditorToState();
  };

  const insertLayoutBlock = (
    blockType: 'two-columns' | 'image-text' | 'quote' | 'faq' | 'cta'
  ) => {
    setShowLayoutDropdown(false);
    if (blockType === 'two-columns') {
      insertHtmlSnippet(
        `<div class="grid grid-cols-1 md:grid-cols-2 gap-4 my-4" data-block="two-columns">
          <div class="p-4 rounded-xl bg-[#FAF7F2] border border-[#e7e0d0]">
            <h3>Column One Heading</h3>
            <p>Write helpful Unani wellness guidance or herbal preparation steps here.</p>
          </div>
          <div class="p-4 rounded-xl bg-[#FAF7F2] border border-[#e7e0d0]">
            <h3>Column Two Heading</h3>
            <p>Add complementary tips, dosage notes, or precautions here.</p>
          </div>
        </div><p></p>`
      );
    } else if (blockType === 'image-text') {
      const imgSrc =
        form.coverImage && isSafeUrl(form.coverImage, true)
          ? escapeHtml(form.coverImage)
          : '';
      insertHtmlSnippet(
        `<div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-center my-4 p-4 rounded-xl bg-[#FAF7F2] border border-[#e7e0d0]" data-block="image-text">
          ${
            imgSrc
              ? `<img src="${imgSrc}" alt="${escapeHtml(form.title || 'Herbal care')}" class="w-full rounded-xl object-cover" />`
              : `<div class="p-6 rounded-xl bg-emerald-900/10 text-center text-sm font-semibold">Upload or paste an image URL here</div>`
          }
          <div>
            <h3>Key Herbal Highlight</h3>
            <p>Explain how this traditional formulation supports daily balance and wellness.</p>
          </div>
        </div><p></p>`
      );
    } else if (blockType === 'quote') {
      insertHtmlSnippet(
        `<blockquote class="my-4" data-block="quote">
          <p>“Classical Tibb-e-Unani emphasizes balance in diet, sleep, and seasonal herbal care.”</p>
          <p><strong>— Karar Matab Editorial</strong></p>
        </blockquote><p></p>`
      );
    } else if (blockType === 'faq') {
      insertHtmlSnippet(
        `<div class="my-4 space-y-2" data-block="faq">
          <h3>Frequently Asked Question</h3>
          <details open class="p-4 rounded-xl bg-[#FAF7F2] border border-[#e7e0d0]">
            <summary class="font-bold cursor-pointer">How should this remedy be used safely?</summary>
            <p>Follow the label directions and consult a qualified Hakeem or physician if pregnant, nursing, or taking prescription medication.</p>
          </details>
        </div><p></p>`
      );
    } else if (blockType === 'cta') {
      insertHtmlSnippet(
        `<div class="my-4 p-5 rounded-2xl bg-[#054223] text-white text-center" data-block="cta">
          <h3>Need Personal Guidance from Our Hakeem?</h3>
          <p>Book an online consultation or message our dispensary on WhatsApp.</p>
          <p><a href="#page/consult" class="inline-block px-5 py-2.5 rounded-xl bg-[#dcb555] text-[#054223] font-bold">Book Consultation</a></p>
        </div><p></p>`
      );
    }
  };

  const handleInsertTable = () => {
    insertHtmlSnippet(
      `<table class="w-full my-4 border-collapse">
        <thead>
          <tr><th>Ingredient</th><th>Traditional Role</th><th>Usage Note</th></tr>
        </thead>
        <tbody>
          <tr><td>Example Herb</td><td>General Wellness</td><td>As advised</td></tr>
        </tbody>
      </table><p></p>`
    );
  };

  const handleInsertButton = () => {
    const label = btnLabel.trim() || 'Shop Now';
    const url = btnUrl.trim();
    if (!isSafeUrl(url, false)) {
      setFeedback({ type: 'error', text: 'Please enter a valid http(s), /, or # button URL.' });
      return;
    }
    insertHtmlSnippet(
      `<p class="my-3"><a href="${escapeHtml(url)}" class="inline-block px-5 py-2.5 rounded-xl bg-[#054223] text-white font-bold no-underline">${escapeHtml(label)}</a></p>`
    );
    setShowButtonModal(false);
  };

  const handleInsertProductCard = (product: Product) => {
    const imgUrl = product.image && isSafeUrl(product.image, true) ? escapeHtml(product.image) : '';
    const priceText = escapeHtml(formatStorePrice(product.price, currency));
    insertHtmlSnippet(
      `<div class="my-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#e7e0d0] flex flex-col sm:flex-row gap-4 items-center" data-block="product-card" data-product-id="${escapeHtml(product.id)}">
        ${imgUrl ? `<img src="${imgUrl}" alt="${escapeHtml(product.name)}" class="w-24 h-24 rounded-xl object-cover shrink-0" />` : ''}
        <div class="flex-1 min-w-0">
          <h3>${escapeHtml(product.name)}</h3>
          <p>${escapeHtml(product.category)} • <strong>${priceText}</strong></p>
          <p><a href="#product/${escapeHtml(product.id)}" class="inline-block px-4 py-2 rounded-lg bg-[#054223] text-white font-bold">View Product</a></p>
        </div>
      </div><p></p>`
    );
    setForm((prev) => ({
      ...prev,
      relatedProductId: prev.relatedProductId || product.id,
    }));
    setShowProductModal(false);
    onNotify(`Inserted product card: ${product.name}`);
  };

  const handleInsertLink = () => {
    const url = linkUrl.trim();
    if (!isSafeUrl(url, false)) {
      setFeedback({ type: 'error', text: 'Please enter a valid link URL.' });
      return;
    }
    const text = linkText.trim() || url;
    insertHtmlSnippet(`<a href="${escapeHtml(url)}">${escapeHtml(text)}</a>`);
    setLinkUrl('');
    setLinkText('');
    setShowLinkModal(false);
  };

  const handleInsertInlineImage = () => {
    const src = inlineImgUrl.trim();
    if (!isSafeUrl(src, true)) {
      setFeedback({ type: 'error', text: 'Please provide a valid image URL or upload an image.' });
      return;
    }
    insertHtmlSnippet(
      `<figure class="my-4"><img src="${escapeHtml(src)}" alt="${escapeHtml(inlineImgAlt.trim() || 'Article image')}" class="w-full rounded-xl" />${
        inlineImgAlt.trim() ? `<figcaption class="text-xs text-gray-500 mt-1">${escapeHtml(inlineImgAlt.trim())}</figcaption>` : ''
      }</figure><p></p>`
    );
    setInlineImgUrl('');
    setInlineImgAlt('');
    setShowImageModal(false);
  };

  const handleInsertVideoLink = () => {
    const url = videoUrl.trim();
    if (!isSafeUrl(url, false)) {
      setFeedback({ type: 'error', text: 'Please provide a valid video URL (e.g., YouTube or Vimeo link).' });
      return;
    }
    insertHtmlSnippet(
      `<div class="my-4 p-4 rounded-xl bg-[#FAF7F2] border border-[#e7e0d0]" data-block="video-link">
        <p><strong>Watch Video Guide:</strong> <a href="${escapeHtml(url)}" target="_blank">${escapeHtml(url)}</a></p>
      </div><p></p>`
    );
    setVideoUrl('');
    setShowVideoModal(false);
  };

  const handleCoverUpload = async (file: File) => {
    if (!authToken) {
      setFeedback({
        type: 'error',
        text: 'Admin sign-in is required to upload cover images.',
      });
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please choose a valid image file (PNG, JPG, WebP).' });
      return;
    }
    setUploadingCover(true);
    setFeedback(null);
    try {
      const res = await uploadProductImage(file);
      if (res.ok && res.data?.url) {
        setForm((prev) => ({ ...prev, coverImage: res.data!.url }));
        onNotify('Cover image uploaded.');
      } else {
        setFeedback({ type: 'error', text: res.error || 'Cover image upload failed.' });
      }
    } finally {
      setUploadingCover(false);
    }
  };

  const handleInlineImageUpload = async (file: File) => {
    if (!authToken) {
      setFeedback({ type: 'error', text: 'Admin sign-in is required to upload images.' });
      return;
    }
    const res = await uploadProductImage(file);
    if (res.ok && res.data?.url) {
      setInlineImgUrl(res.data.url);
      onNotify('Image uploaded and ready to insert.');
    } else {
      setFeedback({ type: 'error', text: res.error || 'Image upload failed.' });
    }
  };

  const submitPost = async (action: 'draft' | 'publish') => {
    setFeedback(null);
    if (!authToken) {
      setFeedback({
        type: 'error',
        text: 'You must be signed in as an admin to save or publish blog posts.',
      });
      return;
    }

    const latestHtml = showHtmlSource
      ? form.contentHtml
      : editorRef.current?.innerHTML ?? form.contentHtml;
    const sanitizedHtml = sanitizeBlogHtml(latestHtml);

    const title = form.title.trim();
    const excerpt = form.excerpt.trim();
    const author = form.author.trim();
    const category = form.category.trim();
    const finalSlug = slugifyBlogTitle(form.slug || title);

    if (!title) {
      setFeedback({ type: 'error', text: 'Title is required.' });
      return;
    }
    if (!excerpt) {
      setFeedback({ type: 'error', text: 'Excerpt (Short Summary) is required.' });
      return;
    }
    if (!author) {
      setFeedback({ type: 'error', text: 'Author name is required.' });
      return;
    }
    if (!category) {
      setFeedback({ type: 'error', text: 'Please select a category from Manage Categories.' });
      return;
    }
    if (!finalSlug) {
      setFeedback({ type: 'error', text: 'Please provide a valid URL-friendly slug.' });
      return;
    }
    if (duplicateSlugPost) {
      setFeedback({
        type: 'error',
        text: `Slug "${finalSlug}" is already used by "${duplicateSlugPost.title}". Please make it unique.`,
      });
      return;
    }
    if (action === 'publish' && !extractParagraphsFromHtml(sanitizedHtml).length) {
      setFeedback({
        type: 'error',
        text: 'Please write your post content or insert a layout block before publishing.',
      });
      return;
    }

    const nextStatus: BlogStatus =
      action === 'draft'
        ? 'draft'
        : form.status === 'scheduled'
        ? 'scheduled'
        : 'published';

    const scheduledIso = pktInputToIso(form.scheduledAtInput);
    if (nextStatus === 'scheduled' && !scheduledIso) {
      setFeedback({
        type: 'error',
        text: 'Please choose a valid Schedule Date & Time (PKT).',
      });
      return;
    }

    const paragraphs = extractParagraphsFromHtml(sanitizedHtml);
    const readTime = estimateReadTime(sanitizedHtml || excerpt);
    const isEditing = Boolean(form.id);
    const payload: BlogArticle = {
      id: form.id || `blog-${Date.now()}`,
      title,
      slug: finalSlug,
      excerpt,
      summary: excerpt,
      author,
      category,
      readTime,
      content: paragraphs.length > 0 ? paragraphs : [excerpt],
      contentHtml: sanitizedHtml,
      relatedProductId: form.relatedProductId,
      status: nextStatus,
      scheduledAt: scheduledIso,
      coverImage: form.coverImage.trim(),
      seoKeywords: form.seoKeywords.trim(),
      tags: form.tags.trim(),
      metaTitle: form.metaTitle.trim(),
      metaDescription: form.metaDescription.trim(),
      canonicalUrl: form.canonicalUrl.trim(),
      robotsMeta: form.robotsMeta.trim() || 'index, follow',
      ogImage: form.ogImage.trim(),
      displayPage: form.displayPage,
      displaySection: form.displaySection,
      featureOn: form.featureOn,
      showInRelated: form.showInRelated,
      isFeatured: form.isFeatured,
    };

    setSavingStatus(action);
    try {
      const res = await onSaveBlog(payload, isEditing);
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Could not save blog post. Please check your connection and try again.',
        });
        return;
      }
      const saved = res.blog || payload;
      setForm(blogToForm(saved, defaultCatName));
      const msg =
        nextStatus === 'draft'
          ? `Draft saved: "${saved.title}"`
          : nextStatus === 'scheduled'
          ? `Post scheduled for ${formatPktDisplayDate(saved.scheduledAt)} (PKT)`
          : `Post published live: "${saved.title}"`;
      setFeedback({
        type: res.warning ? 'warning' : 'success',
        text: res.warning ? `${msg}. Note: ${res.warning}` : msg,
      });
    } finally {
      setSavingStatus(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeletePost) return;
    setDeletingId(confirmDeletePost.id);
    try {
      const res = await onDeleteBlog(confirmDeletePost.id);
      if (res.ok) {
        setConfirmDeletePost(null);
        onNotify('Blog post deleted.');
      } else {
        setFeedback({ type: 'error', text: res.error || 'Failed to delete blog post.' });
        setConfirmDeletePost(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const toggleFeaturePage = (key: string) => {
    setForm((prev) => {
      const has = prev.featureOn.includes(key);
      return {
        ...prev,
        featureOn: has
          ? prev.featureOn.filter((v) => v !== key)
          : [...prev.featureOn, key],
      };
    });
  };

  const previewTitle = form.metaTitle.trim() || form.title.trim() || 'Karar Matab Blog';
  const previewSlug = slugifyBlogTitle(form.slug || form.title) || 'karar-matab-blog';
  const previewDesc =
    form.metaDescription.trim() ||
    form.excerpt.trim() ||
    'Natural health tips and herbal oils';

  const matchedProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return catalog
      .filter((p) =>
        !q
          ? true
          : p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [catalog, productSearch]);

  /* -------------------------------------------------------------------------- */
  /*                                 LIST VIEW                                  */
  /* -------------------------------------------------------------------------- */
  if (mode === 'list') {
    return (
      <div className="space-y-5">
        {/* Header Bar */}
        <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#054223] text-white flex items-center justify-center shrink-0 shadow-xs">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-lg text-[#054223] dark:text-white leading-tight">
                Blog Post Management
              </h2>
              <p className="text-xs text-gray-500 dark:text-emerald-200/75 mt-0.5">
                Create, schedule (PKT), and manage herbal wellness articles
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewPost}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Post</span>
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'All Posts', value: counts.total, key: 'all' as const, tone: 'text-[#054223] dark:text-white' },
            { label: 'Published', value: counts.published, key: 'published' as const, tone: 'text-[#16a34a]' },
            { label: 'Scheduled (PKT)', value: counts.scheduled, key: 'scheduled' as const, tone: 'text-amber-600 dark:text-amber-400' },
            { label: 'Drafts', value: counts.draft, key: 'draft' as const, tone: 'text-gray-600 dark:text-gray-300' },
          ].map((stat) => (
            <button
              key={stat.key}
              type="button"
              onClick={() => setListStatusFilter(stat.key)}
              className={`text-left rounded-2xl p-4 bg-white dark:bg-[#13241b] border transition-colors cursor-pointer ${
                listStatusFilter === stat.key
                  ? 'border-[#16a34a] ring-1 ring-[#16a34a]/30'
                  : 'border-gray-200 dark:border-emerald-900 hover:border-emerald-300'
              }`}
            >
              <p className="text-[11px] font-semibold text-gray-500 dark:text-emerald-200/70">
                {stat.label}
              </p>
              <p className={`text-2xl font-extrabold mt-1 tabular-nums ${stat.tone}`}>
                {stat.value}
              </p>
            </button>
          ))}
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 border ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : feedback.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filter Bar + Table */}
        <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-gray-100 dark:border-emerald-900/70 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Search title, category, slug, author..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-gray-50 dark:bg-[#0e1b14] text-xs outline-none focus:border-[#16a34a]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'published', 'scheduled', 'draft'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setListStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                    listStatusFilter === st
                      ? 'bg-[#054223] text-white'
                      : 'bg-gray-100 dark:bg-[#0e1b14] text-gray-600 dark:text-emerald-200 hover:bg-gray-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredList.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FileText className="w-8 h-8 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-gray-700 dark:text-white">
                No blog posts match your filter
              </p>
              <p className="text-xs text-gray-500">
                Click &ldquo;Add New Post&rdquo; to create your first herbal wellness article.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-[#0e1b14] text-[11px] font-bold text-gray-500 dark:text-emerald-200/70 uppercase tracking-wide border-b border-gray-100 dark:border-emerald-900">
                  <tr>
                    <th className="px-4 py-3">Post</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date (PKT)</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/60">
                  {filteredList.map((post) => {
                    const status: BlogStatus =
                      post.status === 'draft' || post.status === 'scheduled'
                        ? post.status
                        : 'published';
                    return (
                      <tr
                        key={post.id}
                        className="hover:bg-[#f8fbf9] dark:hover:bg-emerald-950/30 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <div className="w-12 h-10 rounded-lg bg-emerald-50 dark:bg-[#0e1b14] border border-gray-200 dark:border-emerald-900 overflow-hidden shrink-0 flex items-center justify-center">
                              {post.coverImage ? (
                                <img
                                  src={post.coverImage}
                                  alt={post.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-gray-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-gray-900 dark:text-white truncate max-w-[300px]">
                                  {post.title}
                                </p>
                                {post.isFeatured && (
                                  <span title="Featured Blog" className="text-amber-500 shrink-0">
                                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-gray-500 dark:text-emerald-200/70 truncate max-w-[300px]">
                                /blog/{post.slug || slugifyBlogTitle(post.title)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-[#054223] dark:text-emerald-200 font-semibold text-[11px]">
                            {post.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                              status === 'published'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                : status === 'scheduled'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                                : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                status === 'published'
                                  ? 'bg-[#16a34a]'
                                  : status === 'scheduled'
                                  ? 'bg-amber-500'
                                  : 'bg-gray-400'
                              }`}
                            />
                            {status}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-emerald-100/80">
                          {formatPktDisplayDate(post.scheduledAt || post.createdAt)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditPost(post)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 text-[#054223] dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950 font-bold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePost(post)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 font-bold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Delete Confirmation Modal (React-based, no window.confirm) */}
        {confirmDeletePost && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-emerald-900 space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-display font-bold text-base text-gray-900 dark:text-white">
                    Delete Blog Post?
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                    Are you sure you want to permanently delete{' '}
                    <strong>&ldquo;{confirmDeletePost.title}&rdquo;</strong>? This action cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeletePost(null)}
                  className="px-4 py-2 rounded-xl border border-gray-300 dark:border-emerald-800 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingId === confirmDeletePost.id}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {deletingId === confirmDeletePost.id ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                                 FORM VIEW                                  */
  /* -------------------------------------------------------------------------- */
  return (
    <div className="space-y-4 pb-6">
      {/* Header matching screenshot */}
      <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#054223] text-white flex items-center justify-center shrink-0 shadow-xs">
            <PenTool className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-lg text-[#054223] dark:text-white leading-tight">
              Blog Post Management
            </h2>
            <p className="text-xs text-gray-500 dark:text-emerald-200/75 mt-0.5">
              {form.id ? 'Edit blog post' : 'Create and manage blog posts'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMode('list');
            setFeedback(null);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#16a34a] text-[#054223] dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-xs font-bold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to List</span>
        </button>
      </div>

      {/* Inline Status / Validation Alert */}
      {feedback && (
        <div
          role="alert"
          className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 border ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : feedback.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TOP 2-COLUMN GRID: Post Basics (Left) + SEO & URL (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* POST BASICS */}
        <section className="xl:col-span-7 bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#16a34a]" />
            <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white">
              Post Basics
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: nextTitle,
                    slug: prev.slugEditedManually ? prev.slug : slugifyBlogTitle(nextTitle),
                  }));
                }}
                placeholder="Enter blog post title..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
                Excerpt (Short Summary) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.excerpt}
                onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                placeholder="Write a short summary of your post..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
                  Author <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#054223] dark:text-emerald-300 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={form.author}
                    onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                    placeholder="e.g. Karar Matab Editor"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
                  Schedule Date &amp; Time <span className="text-red-500">*</span>{' '}
                  <span className="font-normal text-[10px] text-gray-400">(PKT)</span>
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-[#054223] dark:text-emerald-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="datetime-local"
                    value={form.scheduledAtInput}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, scheduledAtInput: e.target.value }))
                    }
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
              <div>
                <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Tag className="w-3.5 h-3.5 text-[#054223] dark:text-emerald-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                  >
                    <option value="">Select a category...</option>
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
                  Cover Image
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <ImageIcon className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={form.coverImage}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, coverImage: e.target.value }))
                      }
                      placeholder="https://example.com/image.jpg"
                      className="w-full pl-8 pr-2.5 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                    />
                  </div>
                  <input
                    ref={coverFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleCoverUpload(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0b5d2b] hover:bg-[#074d1b] text-white font-bold shrink-0 disabled:opacity-60 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingCover ? '...' : 'Upload'}</span>
                  </button>
                </div>
                <p className="text-[10.5px] text-gray-500 mt-1">Recommended size: 1200×630px</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
                  Status
                </label>
                <div className="relative">
                  <span
                    className={`w-2.5 h-2.5 rounded-full absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                      form.status === 'published'
                        ? 'bg-[#16a34a]'
                        : form.status === 'scheduled'
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                  />
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as BlogStatus,
                      }))
                    }
                    className="w-full pl-8 pr-8 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
              </div>

              {form.coverImage && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-gray-50 dark:bg-[#0e1b14] border border-gray-200 dark:border-emerald-900">
                  <img
                    src={form.coverImage}
                    alt="Cover preview"
                    className="w-16 h-10 rounded-lg object-cover shrink-0"
                  />
                  <span className="text-[11px] text-gray-600 dark:text-emerald-200 truncate flex-1">
                    Cover image ready
                  </span>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, coverImage: '' }))}
                    className="text-gray-400 hover:text-red-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SEO & URL */}
        <section className="xl:col-span-5 bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-[#054223] dark:text-[#dcb555]" />
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white">
                SEO &amp; URL{' '}
                <span className="font-normal text-xs text-[#16a34a]">(Optional)</span>
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-20 h-2 rounded-full bg-gray-200 dark:bg-emerald-950 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    seoScore >= 75 ? 'bg-[#16a34a]' : seoScore >= 45 ? 'bg-amber-500' : 'bg-gray-400'
                  }`}
                  style={{ width: `${seoScore}%` }}
                />
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-[#054223] dark:text-emerald-200 text-[10.5px] font-extrabold tabular-nums">
                {seoScore}%
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1 font-bold text-gray-800 dark:text-gray-200 mb-1">
                  <Link2 className="w-3 h-3 text-[#054223]" />
                  <span>Slug (URL-friendly)</span>
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      slug: e.target.value,
                      slugEditedManually: true,
                    }))
                  }
                  onBlur={() =>
                    setForm((prev) => ({
                      ...prev,
                      slug: slugifyBlogTitle(prev.slug || prev.title),
                    }))
                  }
                  placeholder="karar-matab-blog-post"
                  className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none ${
                    duplicateSlugPost
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-gray-200 dark:border-emerald-800 focus:border-[#16a34a]'
                  }`}
                />
                {duplicateSlugPost && (
                  <p className="text-[10.5px] text-red-600 mt-1">
                    Already used by another post. Must be unique.
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-center gap-1 font-bold text-gray-800 dark:text-gray-200 mb-1">
                  <Tag className="w-3 h-3 text-[#054223]" />
                  <span>SEO Keywords</span>
                </label>
                <input
                  type="text"
                  value={form.seoKeywords}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, seoKeywords: e.target.value }))
                  }
                  placeholder="herbal oils, natural health, kararmatab"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1 font-bold text-gray-800 dark:text-gray-200 mb-1">
                <Tag className="w-3 h-3 text-[#054223]" />
                <span>Tags</span>
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm((prev) => ({ ...prev, tags: e.target.value }))}
                placeholder="herbal, wellness, health"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-gray-800 dark:text-gray-200">
                    Meta Title (60 chars)
                  </label>
                  <span
                    className={`text-[10.5px] font-semibold tabular-nums ${
                      form.metaTitle.length > 60 ? 'text-red-500' : 'text-gray-500'
                    }`}
                  >
                    {form.metaTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={80}
                  value={form.metaTitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, metaTitle: e.target.value }))
                  }
                  placeholder="Karar Matab Blog"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-gray-800 dark:text-gray-200">
                    Meta Description (160 chars)
                  </label>
                  <span
                    className={`text-[10.5px] font-semibold tabular-nums ${
                      form.metaDescription.length > 160 ? 'text-red-500' : 'text-gray-500'
                    }`}
                  >
                    {form.metaDescription.length}/160
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={200}
                  value={form.metaDescription}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, metaDescription: e.target.value }))
                  }
                  placeholder="Natural health tips and herbal oils"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white outline-none focus:border-[#16a34a]"
                />
              </div>
            </div>

            {/* Google Search Preview */}
            <div className="rounded-xl bg-[#f0faf4] dark:bg-[#0d2217] border border-emerald-200/80 dark:border-emerald-900 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#054223] dark:text-emerald-200">
                <span className="w-4 h-4 rounded-full bg-white text-[#4285F4] font-extrabold text-[11px] inline-flex items-center justify-center shadow-2xs">
                  G
                </span>
                <span>Google Search Preview</span>
              </div>
              <p className="text-[13.5px] font-semibold text-[#1a0dab] dark:text-blue-300 truncate">
                {previewTitle}
              </p>
              <p className="text-[11px] text-[#006621] dark:text-emerald-400 truncate">
                https://kararmatab.vercel.app/blog/{previewSlug}
              </p>
              <p className="text-[11.5px] text-gray-600 dark:text-gray-300 line-clamp-2">
                {previewDesc}
              </p>
            </div>

            {/* Advanced SEO Settings collapsible */}
            <div className="rounded-xl border border-gray-200 dark:border-emerald-900 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvancedSeo((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between bg-gray-50 dark:bg-[#0e1b14] font-bold text-gray-800 dark:text-gray-100 cursor-pointer"
              >
                <span>Advanced SEO Settings</span>
                {showAdvancedSeo ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {showAdvancedSeo && (
                <div className="p-3.5 space-y-2.5 bg-white dark:bg-[#13241b] border-t border-gray-100 dark:border-emerald-900">
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Canonical URL
                    </label>
                    <input
                      type="text"
                      value={form.canonicalUrl}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, canonicalUrl: e.target.value }))
                      }
                      placeholder="https://kararmatab.vercel.app/blog/..."
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Robots Meta
                      </label>
                      <select
                        value={form.robotsMeta}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, robotsMeta: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] outline-none"
                      >
                        <option value="index, follow">index, follow</option>
                        <option value="noindex, follow">noindex, follow</option>
                        <option value="noindex, nofollow">noindex, nofollow</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        OG Image URL
                      </label>
                      <input
                        type="text"
                        value={form.ogImage}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, ogImage: e.target.value }))
                        }
                        placeholder="Defaults to cover image"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* PLACEMENT & FEATURING */}
      <section className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-4 h-4 text-[#16a34a]" />
          <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white">
            Placement &amp; Featuring{' '}
            <span className="font-normal text-xs text-[#16a34a]">(Optional)</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-center text-xs">
          <div className="xl:col-span-3">
            <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
              Display On Page
            </label>
            <select
              value={form.displayPage}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, displayPage: e.target.value }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] outline-none focus:border-[#16a34a]"
            >
              {DISPLAY_PAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-[10.5px] text-gray-500 mt-1">
              Which page should this appear on?
            </p>
          </div>

          <div className="xl:col-span-3">
            <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1">
              Display Section
            </label>
            <select
              value={form.displaySection}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, displaySection: e.target.value }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] outline-none focus:border-[#16a34a]"
            >
              {DISPLAY_SECTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-[10.5px] text-gray-500 mt-1">
              Bind to a specific section?
            </p>
          </div>

          <div className="xl:col-span-3">
            <label className="block font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Feature On These Pages
            </label>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
              {FEATURE_PAGE_OPTIONS.map((opt) => (
                <label
                  key={opt.key}
                  className="inline-flex items-center gap-2 text-gray-700 dark:text-gray-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.featureOn.includes(opt.key)}
                    onChange={() => toggleFeaturePage(opt.key)}
                    className="rounded border-gray-300 accent-[#16a34a]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="xl:col-span-3 flex flex-col sm:flex-row xl:flex-row items-start sm:items-center gap-4">
            <label className="inline-flex items-start gap-2.5 cursor-pointer">
              <button
                type="button"
                role="switch"
                aria-checked={form.showInRelated}
                onClick={() =>
                  setForm((prev) => ({ ...prev, showInRelated: !prev.showInRelated }))
                }
                className={`w-10 h-5.5 rounded-full relative transition-colors shrink-0 mt-0.5 cursor-pointer ${
                  form.showInRelated ? 'bg-[#16a34a]' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-white shadow absolute top-0.5 transition-all ${
                    form.showInRelated ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
              <span>
                <span className="block font-bold text-gray-900 dark:text-white leading-tight">
                  Show in Related Posts
                </span>
                <span className="text-[10.5px] text-gray-500">
                  Display in related articles
                </span>
              </span>
            </label>

            <label className="inline-flex items-start gap-2.5 cursor-pointer">
              <button
                type="button"
                role="switch"
                aria-checked={form.isFeatured}
                onClick={() =>
                  setForm((prev) => ({ ...prev, isFeatured: !prev.isFeatured }))
                }
                className={`w-10 h-5.5 rounded-full relative transition-colors shrink-0 mt-0.5 cursor-pointer ${
                  form.isFeatured ? 'bg-[#16a34a]' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-white shadow absolute top-0.5 transition-all ${
                    form.isFeatured ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
              <span>
                <span className="block font-bold text-gray-900 dark:text-white leading-tight">
                  Featured Blog
                </span>
                <span className="text-[10.5px] text-gray-500">Mark as featured</span>
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* WRITE YOUR POST (RICH TEXT EDITOR + LAYOUT BLOCKS) */}
      <section
        className={`bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3.5 shadow-xs ${
          isFullscreenEditor ? 'fixed inset-3 z-50 overflow-y-auto shadow-2xl' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#16a34a]" />
            <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white">
              Write Your Post <span className="text-red-500">*</span>
            </h3>
          </div>
          <span className="text-[11px] text-gray-500">
            Estimated read time: {estimateReadTime(form.contentHtml || form.excerpt)}
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Main Editor Area */}
          <div className="xl:col-span-9 space-y-3">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-1 p-2 rounded-xl bg-gray-50 dark:bg-[#0e1b14] border border-gray-200 dark:border-emerald-900">
              <button type="button" title="Undo" onClick={() => execCmd('undo')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Redo" onClick={() => execCmd('redo')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <span className="w-px h-5 bg-gray-200 dark:bg-emerald-800 mx-1" />
              <button type="button" title="Bold" onClick={() => execCmd('bold')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Italic" onClick={() => execCmd('italic')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <Italic className="w-3.5 h-3.5" />
              </button>
              <select
                value={headingLevel}
                onChange={(e) =>
                  applyHeadingBlock(e.target.value as 'P' | 'H1' | 'H2' | 'H3')
                }
                className="px-2 py-1 rounded-lg border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-xs font-bold text-gray-800 dark:text-gray-100"
              >
                <option value="P">P</option>
                <option value="H1">H1</option>
                <option value="H2">H2</option>
                <option value="H3">H3</option>
              </select>
              <span className="w-px h-5 bg-gray-200 dark:bg-emerald-800 mx-1" />
              <button type="button" title="Align Left" onClick={() => execCmd('justifyLeft')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Align Center" onClick={() => execCmd('justifyCenter')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Align Right" onClick={() => execCmd('justifyRight')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <AlignRight className="w-3.5 h-3.5" />
              </button>
              <span className="w-px h-5 bg-gray-200 dark:bg-emerald-800 mx-1" />
              <button type="button" title="Bullet List" onClick={() => execCmd('insertUnorderedList')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <List className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Numbered List" onClick={() => execCmd('insertOrderedList')} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <span className="w-px h-5 bg-gray-200 dark:bg-emerald-800 mx-1" />
              <button type="button" title="Insert Link" onClick={() => setShowLinkModal(true)} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <Link2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Insert Image" onClick={() => setShowImageModal(true)} className="px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-xs font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-1 cursor-pointer">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Image</span>
              </button>
              <button type="button" title="Insert Video Link" onClick={() => setShowVideoModal(true)} className="px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-xs font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-1 cursor-pointer">
                <Video className="w-3.5 h-3.5" />
                <span>Video</span>
              </button>
              <span className="w-px h-5 bg-gray-200 dark:bg-emerald-800 mx-1" />
              <button
                type="button"
                title="Toggle HTML Source"
                onClick={() => {
                  if (!showHtmlSource && editorRef.current) {
                    setForm((prev) => ({ ...prev, contentHtml: editorRef.current?.innerHTML || '' }));
                  }
                  setShowHtmlSource((v) => !v);
                }}
                className={`p-2 rounded-lg cursor-pointer ${
                  showHtmlSource
                    ? 'bg-[#054223] text-white'
                    : 'hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Insert Table" onClick={handleInsertTable} className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 cursor-pointer">
                <TableIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Fullscreen Editor"
                onClick={() => setIsFullscreenEditor((v) => !v)}
                className="p-2 rounded-lg hover:bg-white dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-200 ms-auto cursor-pointer"
              >
                {isFullscreenEditor ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Action Pills Row: Add Button | Add Product | Add Layout */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowButtonModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b5d2b] hover:bg-[#054223] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <MousePointerClick className="w-3.5 h-3.5" />
                <span>Add Button</span>
              </button>

              <button
                type="button"
                onClick={() => setShowProductModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b5d2b] hover:bg-[#054223] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowLayoutDropdown((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b5d2b] hover:bg-[#054223] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Add Layout</span>
                </button>
                {showLayoutDropdown && (
                  <div className="absolute left-0 top-full mt-1.5 w-48 rounded-xl bg-white dark:bg-[#13241b] border border-gray-200 dark:border-emerald-800 shadow-xl py-1.5 z-20 text-xs">
                    {[
                      { id: 'two-columns' as const, label: 'Two Columns' },
                      { id: 'image-text' as const, label: 'Image + Text' },
                      { id: 'quote' as const, label: 'Quote' },
                      { id: 'faq' as const, label: 'FAQ' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => insertLayoutBlock(opt.id)}
                        className="w-full text-left px-3.5 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-950 font-semibold text-gray-800 dark:text-gray-100 cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Editable Surface */}
            {showHtmlSource ? (
              <textarea
                rows={12}
                value={form.contentHtml}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, contentHtml: e.target.value }))
                }
                placeholder="<p>Write clean HTML content here...</p>"
                className="w-full min-h-[240px] rounded-2xl border border-dashed border-gray-300 dark:border-emerald-800 bg-[#FAF8F2] dark:bg-[#0e1b14] p-4 text-xs font-mono text-gray-800 dark:text-emerald-100 outline-none focus:border-[#16a34a]"
              />
            ) : (
              <div className="relative">
                {!form.contentHtml.replace(/<[^>]+>/g, '').trim() && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-gray-400 gap-2">
                    <FileText className="w-8 h-8 opacity-60" />
                    <p className="text-xs font-medium">
                      Click &lsquo;Add Layout&rsquo; above to start writing...
                    </p>
                  </div>
                )}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={syncEditorToState}
                  className="min-h-[240px] rounded-2xl border border-dashed border-gray-300 dark:border-emerald-800 bg-[#FCFCFB] dark:bg-[#0e1b14] p-5 text-sm leading-relaxed text-gray-900 dark:text-gray-100 outline-none focus:border-[#16a34a] [&_h1]:text-2xl [&_h1]:font-extrabold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:list-decimal [&_ol]:ps-6 [&_blockquote]:border-s-4 [&_blockquote]:border-[#dcb555] [&_blockquote]:ps-4 [&_blockquote]:italic [&_blockquote]:bg-[#FAF7F2] [&_blockquote]:py-2 [&_a]:text-[#054223] [&_a]:underline"
                />
              </div>
            )}
          </div>

          {/* Right Sidebar: Layout Blocks matching screenshot */}
          <aside className="xl:col-span-3 rounded-2xl overflow-hidden border border-gray-200 dark:border-emerald-900 bg-white dark:bg-[#0e1b14] shadow-xs">
            <div className="bg-[#0b5d2b] text-white px-4 py-2.5 flex items-center gap-2 text-xs font-bold">
              <LayoutGrid className="w-4 h-4" />
              <span>Layout Blocks</span>
            </div>
            <div className="p-2.5 space-y-1.5 text-xs">
              {[
                { id: 'two-columns' as const, label: 'Two Columns', icon: Columns2 },
                { id: 'image-text' as const, label: 'Image + Text', icon: ImageIcon },
                { id: 'quote' as const, label: 'Quote', icon: Quote },
                { id: 'faq' as const, label: 'FAQ', icon: HelpCircle },
                { id: 'cta' as const, label: 'Call to Action', icon: MousePointerClick },
              ].map((block) => {
                const Icon = block.icon;
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => insertLayoutBlock(block.id)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-100 dark:border-emerald-900 hover:border-[#16a34a] hover:bg-emerald-50/70 dark:hover:bg-emerald-950/60 flex items-center gap-2.5 font-semibold text-gray-800 dark:text-gray-100 transition-colors cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[#054223] dark:text-[#dcb555]" />
                    <span>{block.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </section>

      {/* BOTTOM ACTION BAR matching screenshot */}
      <div className="sticky bottom-0 z-20 bg-white/95 dark:bg-[#13241b]/95 backdrop-blur border border-gray-200 dark:border-emerald-900 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={savingStatus !== null}
            onClick={() => submitPost('draft')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold disabled:opacity-60 cursor-pointer shadow-xs"
          >
            <Save className="w-4 h-4" />
            <span>{savingStatus === 'draft' ? 'Saving...' : 'Save Draft'}</span>
          </button>

          <button
            type="button"
            disabled={savingStatus !== null}
            onClick={() => submitPost('publish')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold disabled:opacity-60 cursor-pointer shadow-xs"
          >
            <Send className="w-4 h-4" />
            <span>
              {savingStatus === 'publish'
                ? 'Saving...'
                : form.status === 'scheduled'
                ? 'Schedule Post'
                : 'Publish Post'}
            </span>
          </button>
        </div>

        <p className="text-[11px] text-gray-500 dark:text-emerald-200/75">
          Times are evaluated in <strong>Pakistan Time (PKT / UTC+5)</strong>.
        </p>
      </div>

      {/* Add Button Modal */}
      {showButtonModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#13241b] rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl border border-gray-200 dark:border-emerald-900 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#054223] dark:text-white">Insert CTA Button</h4>
              <button type="button" onClick={() => setShowButtonModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold mb-1">Button Label</label>
              <input value={btnLabel} onChange={(e) => setBtnLabel(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Destination URL</label>
              <input value={btnUrl} onChange={(e) => setBtnUrl(e.target.value)} placeholder="#page/shop or https://..." className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowButtonModal(false)} className="px-3.5 py-2 rounded-xl border font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleInsertButton} className="px-4 py-2 rounded-xl bg-[#054223] text-white font-bold cursor-pointer">Insert</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Product Picker Modal */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#13241b] rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl border border-gray-200 dark:border-emerald-900 text-xs max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#054223] dark:text-white">Insert Product Card</h4>
              <button type="button" onClick={() => setShowProductModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search existing catalog products..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]"
            />
            <div className="overflow-y-auto space-y-2 pr-1">
              {matchedProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleInsertProductCard(p)}
                  className="w-full text-left p-2.5 rounded-xl border border-gray-200 dark:border-emerald-900 hover:border-[#16a34a] flex items-center gap-3 cursor-pointer"
                >
                  <img src={p.image} alt={p.name} className="w-11 h-11 rounded-lg object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 dark:text-white truncate">{p.name}</p>
                    <p className="text-[11px] text-gray-500">{p.category} • {formatStorePrice(p.price, currency)}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#054223] text-white font-bold">Insert</span>
                </button>
              ))}
              {matchedProducts.length === 0 && (
                <p className="text-center text-gray-500 py-6">No matching products found.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Insert Link Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#13241b] rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl border border-gray-200 dark:border-emerald-900 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#054223] dark:text-white">Insert Link</h4>
              <button type="button" onClick={() => setShowLinkModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold mb-1">Link Text</label>
              <input value={linkText} onChange={(e) => setLinkText(e.target.value)} placeholder="Read more" className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]" />
            </div>
            <div>
              <label className="block font-bold mb-1">URL</label>
              <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowLinkModal(false)} className="px-3.5 py-2 rounded-xl border font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleInsertLink} className="px-4 py-2 rounded-xl bg-[#054223] text-white font-bold cursor-pointer">Insert</button>
            </div>
          </div>
        </div>
      )}

      {/* Insert Image Modal */}
      {showImageModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#13241b] rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl border border-gray-200 dark:border-emerald-900 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#054223] dark:text-white">Insert Image</h4>
              <button type="button" onClick={() => setShowImageModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold mb-1">Image URL or Upload</label>
              <div className="flex gap-2">
                <input value={inlineImgUrl} onChange={(e) => setInlineImgUrl(e.target.value)} placeholder="https://..." className="flex-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]" />
                <input
                  ref={inlineImgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleInlineImageUpload(f);
                    e.target.value = '';
                  }}
                />
                <button type="button" onClick={() => inlineImgInputRef.current?.click()} className="px-3 py-2 rounded-xl bg-[#0b5d2b] text-white font-bold cursor-pointer">
                  Upload
                </button>
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1">Alt Text / Caption</label>
              <input value={inlineImgAlt} onChange={(e) => setInlineImgAlt(e.target.value)} placeholder="Describe the image" className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowImageModal(false)} className="px-3.5 py-2 rounded-xl border font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleInsertInlineImage} className="px-4 py-2 rounded-xl bg-[#054223] text-white font-bold cursor-pointer">Insert</button>
            </div>
          </div>
        </div>
      )}

      {/* Insert Video Modal */}
      {showVideoModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#13241b] rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl border border-gray-200 dark:border-emerald-900 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#054223] dark:text-white">Insert Video Link</h4>
              <button type="button" onClick={() => setShowVideoModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold mb-1">Video URL (YouTube / Vimeo / HTTPS)</label>
              <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0e1b14]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowVideoModal(false)} className="px-3.5 py-2 rounded-xl border font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleInsertVideoLink} className="px-4 py-2 rounded-xl bg-[#054223] text-white font-bold cursor-pointer">Insert</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
