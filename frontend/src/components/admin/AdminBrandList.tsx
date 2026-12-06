import { useEffect, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { fetchAdminBrands, deleteAdminBrand, createAdminBrand, updateAdminBrand } from '../../services/api';
import { Plus, Search, Edit, Trash2, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { pageContainer } from '../../lib/design';

export function AdminBrandList() {
  const { token } = useAdmin();
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState<any>(null);
  const [formData, setFormData] = useState({ name: '', slug: '' });
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadBrands = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await fetchAdminBrands(token);
      setBrands(data || []);
    } catch (e) {
      console.error('Failed to load brands', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBrands();
  }, [token]);

  const handleOpenModal = (brand?: any) => {
    if (brand) {
      setEditingBrand(brand);
      setFormData({ name: brand.name, slug: brand.slug });
    } else {
      setEditingBrand(null);
      setFormData({ name: '', slug: '' });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingBrand(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingBrand) {
        await updateAdminBrand(token, editingBrand.id, formData);
      } else {
        await createAdminBrand(token, formData);
      }
      handleCloseModal();
      loadBrands();
    } catch (err: any) {
      alert(err.message || 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xoá thương hiệu này?')) return;
    if (!token) return;
    try {
      await deleteAdminBrand(token, id);
      loadBrands();
    } catch (err: any) {
      alert(err.message || 'Xoá thất bại');
    }
  };

  const filteredBrands = brands.filter(b =>
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={pageContainer}>
      {/* Header */}
      <header className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white">Quản lý thương hiệu</h1>
            <p className="text-zinc-400 mt-1">{brands.length} thương hiệu</p>
          </div>
          <Button onClick={() => handleOpenModal()} leftIcon={<Plus className="w-4 h-4" />}>
            Thêm thương hiệu
          </Button>
        </div>
      </header>

      {/* Search */}
      <div className="mb-6">
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm thương hiệu..."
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
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Thương hiệu</th>
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Slug</th>
                    <th className="text-right p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Số sản phẩm</th>
                    <th className="text-right p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30">
                  {filteredBrands.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-zinc-400">Không tìm thấy thương hiệu</td>
                    </tr>
                  ) : (
                    filteredBrands.map((brand) => (
                      <tr key={brand.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="p-4 font-medium text-white">{brand.name}</td>
                        <td className="p-4 text-zinc-300 font-mono text-sm">{brand.slug}</td>
                        <td className="p-4 text-right">
                          <Badge type="default" className="bg-clay-500/20 text-clay-400 border-clay-500/30">
                            {brand.productCount || 0} sản phẩm
                          </Badge>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenModal(brand)}
                              className="text-zinc-300 hover:text-clay-400"
                              aria-label={`Sửa ${brand.name}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDelete(brand.id)}
                              className="text-red-400 hover:text-red-300"
                              aria-label={`Xoá ${brand.name}`}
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

            {filteredBrands.length > 0 && (
              <div className="p-4 border-t border-zinc-800/50 flex items-center justify-between">
                <p className="text-sm text-zinc-400">
                  Hiển thị <span className="font-medium text-white">{filteredBrands.length}</span> / {brands.length} thương hiệu
                </p>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight-900/80 backdrop-blur-sm" onClick={handleCloseModal} role="dialog" aria-modal="true" aria-labelledby="brand-modal-title">
          <div className="w-full max-w-md bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
              <h2 id="brand-modal-title" className="font-display text-xl font-bold text-white">
                {editingBrand ? 'Chỉnh sửa thương hiệu' : 'Thêm thương hiệu mới'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/50 transition-colors" aria-label="Đóng">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <Input
                label="Tên thương hiệu *"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ví dụ: Yonex, Victor, Li-Ning..."
                required
                autoFocus
              />
              <Input
                label="Slug (URL friendly)"
                value={formData.slug}
                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }))}
                placeholder="Tự động tạo từ tên"
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <Button variant="secondary" type="button" onClick={handleCloseModal}>
                  Hủy
                </Button>
                <Button variant="primary" isLoading={saving}>
                  {editingBrand ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}