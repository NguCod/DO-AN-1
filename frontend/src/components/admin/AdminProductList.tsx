import { useEffect, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { fetchAdminProducts, fetchAdminBrands, deleteAdminProduct, createAdminProduct, updateAdminProduct } from '../../services/api';
import { Plus, Search, Edit, Trash2, Image, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { formatVND, parsePrice, pageContainer } from '../../lib/design';

interface ProductFormData {
  name: string;
  price: string;
  brandId: number;
  series: string;
  weight: string;
  stiffness: string;
  balance: string;
  playstyle: string;
  imageUrl: string;
  [key: string]: string | number;
}

export function AdminProductList() {
  const { token } = useAdmin();
  const [products, setProducts] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    price: '',
    brandId: 0,
    series: '',
    weight: '',
    stiffness: '',
    balance: '',
    playstyle: '',
    imageUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [prods, brs] = await Promise.all([
        fetchAdminProducts(token),
        fetchAdminBrands(token),
      ]);
      setProducts(prods || []);
      setBrands(brs || []);
    } catch (e) {
      console.error('Failed to load data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleOpenModal = (product?: any) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        price: product.price,
        brandId: product.brandId,
        series: product.series,
        weight: product.weight,
        stiffness: product.stiffness,
        balance: product.balance,
        playstyle: product.playstyle,
        imageUrl: product.imageUrl || '',
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        price: '',
        brandId: 0,
        series: '',
        weight: '',
        stiffness: '',
        balance: '',
        playstyle: '',
        imageUrl: '',
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProduct(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingProduct) {
        await updateAdminProduct(token, editingProduct.id, formData);
      } else {
        await createAdminProduct(token, formData);
      }
      handleCloseModal();
      loadData();
    } catch (err: any) {
      alert(err.message || 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xoá sản phẩm này?')) return;
    if (!token) return;
    try {
      await deleteAdminProduct(token, id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Xoá thất bại');
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!token) return;
    setUploadingImage(true);
    try {
      const data = new FormData();
      data.append('image', file);
      const res = await fetch('http://localhost:3000/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: data,
      });
      const result = await res.json();
      if (res.ok && result.url) {
        setFormData(prev => ({ ...prev, imageUrl: result.url }));
        setShowImageUpload(false);
      } else {
        alert(result.error || 'Upload thất bại');
      }
    } catch (err: any) {
      alert(err.message || 'Upload thất bại');
    } finally {
      setUploadingImage(false);
    }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.brand?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.series.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={pageContainer}>
      {/* Header */}
      <header className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white">Quản lý sản phẩm</h1>
            <p className="text-zinc-400 mt-1">{products.length} sản phẩm</p>
          </div>
          <Button onClick={() => handleOpenModal()} leftIcon={<Plus className="w-4 h-4" />}>
            Thêm sản phẩm
          </Button>
        </div>
      </header>

      {/* Search */}
      <div className="mb-6">
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm theo tên, thương hiệu, dòng..."
          leftIcon={<Search className="w-5 h-5" />}
          className="max-w-md"
        />
      </div>

      {/* Table */}
      <Card variant="default" className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin w-10 h-10 border-4 border-clay-500/20 border-t-clay-500 rounded-full mx-auto mb-4" />
            <p className="text-zinc-400">Đang tải...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead>
                  <tr className="border-b border-zinc-800/50 bg-zinc-900/50">
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Sản phẩm</th>
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider hidden md:table-cell">Thương hiệu</th>
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider hidden lg:table-cell">Dòng</th>
                    <th className="text-right p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Giá</th>
                    <th className="text-center p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Ảnh</th>
                    <th className="text-right p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-zinc-400">Không tìm thấy sản phẩm</td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.imageUrl || '/placeholder.jpg'}
                              alt={product.name}
                              className="w-12 h-12 rounded-lg object-cover bg-zinc-800"
                            />
                            <div>
                              <p className="font-medium text-white truncate max-w-xs">{product.name}</p>
                              <p className="text-xs text-zinc-400">ID: {product.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 hidden md:table-cell">
                          <span className="text-white">{product.brand?.name || 'N/A'}</span>
                        </td>
                        <td className="p-4 hidden lg:table-cell text-zinc-300">{product.series}</td>
                        <td className="p-4 text-right font-display font-bold text-clay-400">
                          {formatVND(parsePrice(product.price))}
                        </td>
                        <td className="p-4 text-center">
                          {product.imageUrl ? (
                            <span className="inline-flex items-center gap-1 text-xs text-clay-400">
                              <Image className="w-3 h-3" /> Có
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                              <Image className="w-3 h-3" /> Không
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenModal(product)}
                              className="text-zinc-300 hover:text-clay-400"
                              aria-label={`Sửa ${product.name}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDelete(product.id)}
                              className="text-red-400 hover:text-red-300"
                              aria-label={`Xoá ${product.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredProducts.length > 0 && (
              <div className="p-4 border-t border-zinc-800/50 flex items-center justify-between">
                <p className="text-sm text-zinc-400">
                  Hiển thị <span className="font-medium text-white">{filteredProducts.length}</span> / {products.length} sản phẩm
                </p>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight-900/80 backdrop-blur-sm" onClick={handleCloseModal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
              <h2 id="modal-title" className="font-display text-xl font-bold text-white">
                {editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/50 transition-colors" aria-label="Đóng">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Tên sản phẩm *"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Nhập tên sản phẩm"
                  required
                />
                <Input
                  label="Giá (VNĐ) *"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  placeholder="Ví dụ: 2500000"
                  required
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Thương hiệu *</label>
                  <select
                    value={formData.brandId}
                    onChange={(e) => setFormData(prev => ({ ...prev, brandId: Number(e.target.value) }))}
                    className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none transition-all"
                    required
                  >
                    <option value={0}>Chọn thương hiệu</option>
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <Input
                  label="Dòng sản phẩm *"
                  value={formData.series}
                  onChange={(e) => setFormData(prev => ({ ...prev, series: e.target.value }))}
                  placeholder="Ví dụ: Astrox, Nanoflare..."
                  required
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <Input
                  label="Trọng lượng"
                  value={formData.weight}
                  onChange={(e) => setFormData(prev => ({ ...prev, weight: e.target.value }))}
                  placeholder="Ví dụ: 85g, 4U..."
                />
                <Input
                  label="Độ cứng"
                  value={formData.stiffness}
                  onChange={(e) => setFormData(prev => ({ ...prev, stiffness: e.target.value }))}
                  placeholder="Ví dụ: Stiff, Medium, Flexible..."
                />
                <Input
                  label="Cân bằng"
                  value={formData.balance}
                  onChange={(e) => setFormData(prev => ({ ...prev, balance: e.target.value }))}
                  placeholder="Ví dụ: Head Heavy, Even, Head Light..."
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Lối chơi"
                  value={formData.playstyle}
                  onChange={(e) => setFormData(prev => ({ ...prev, playstyle: e.target.value }))}
                  placeholder="Ví dụ: Tấn công, Phòng thủ, Cân bằng..."
                />
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Ảnh sản phẩm</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                      placeholder="URL ảnh hoặc upload bên dưới"
                      className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none transition-all pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowImageUpload(true)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 px-3 py-1.5 text-xs font-medium text-clay-400 hover:text-clay-300 bg-clay-400/10 rounded-lg transition-colors"
                    >
                      Upload
                    </button>
                  </div>
                  {formData.imageUrl && (
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="mt-2 w-24 h-24 rounded-lg object-cover border border-zinc-700"
                    />
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <Button variant="secondary" type="button" onClick={handleCloseModal}>
                  Hủy
                </Button>
                <Button variant="primary" isLoading={saving}>
                  {editingProduct ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Upload Modal */}
      {showImageUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight-900/80 backdrop-blur-sm" onClick={() => setShowImageUpload(false)} role="dialog" aria-modal="true" aria-labelledby="upload-title">
          <div className="w-full max-w-md bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6" onClick={e => e.stopPropagation()}>
            <h3 id="upload-title" className="font-display text-lg font-bold text-white mb-4">Upload ảnh sản phẩm</h3>
            <div className="border-2 border-dashed border-zinc-700 rounded-xl p-8 text-center hover:border-clay-400/50 transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                className="hidden"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="cursor-pointer">
                <Image className="w-12 h-12 mx-auto text-zinc-500 mb-3" />
                <p className="text-zinc-300 mb-1">Kéo thả hoặc click để chọn file</p>
                <p className="text-xs text-zinc-500">PNG, JPG, WebP - Tối đa 5MB</p>
              </label>
            </div>
            {uploadingImage && (
              <div className="mt-4 flex items-center justify-center gap-2 text-clay-400">
                <div className="animate-spin w-5 h-5 border-2 border-clay-500/20 border-t-clay-500 rounded-full" />
                <span>Đang upload...</span>
              </div>
            )}
            <div className="mt-4 flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setShowImageUpload(false)}>
                Hủy
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}