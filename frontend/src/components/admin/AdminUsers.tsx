import { useEffect, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { fetchAdminUsers, deleteAdminUser } from '../../services/api';
import { Search, Trash2, Shield, Mail, User as UserIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { pageContainer } from '../../lib/design';

export function AdminUsers() {
  const { token } = useAdmin();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadUsers = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await fetchAdminUsers(token);
      setUsers(data || []);
    } catch (e) {
      console.error('Failed to load users', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [token]);

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xoá người dùng này?')) return;
    if (!token) return;
    try {
      await deleteAdminUser(token, id);
      loadUsers();
    } catch (err: any) {
      alert(err.message || 'Xoá thất bại');
    }
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={pageContainer}>
      {/* Header */}
      <header className="mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Quản lý người dùng</h1>
          <p className="text-zinc-400 mt-1">{users.length} người dùng</p>
        </div>
      </header>

      {/* Search */}
      <div className="mb-6">
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm theo tên, email..."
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
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Người dùng</th>
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Email</th>
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider hidden md:table-cell">Vai trò</th>
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider hidden lg:table-cell">Ngày tạo</th>
                    <th className="text-right p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-zinc-400">Không tìm thấy người dùng</td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-clay-500 to-clay-600 flex items-center justify-center">
                              <span className="font-display text-sm text-white">
                                {user.name?.charAt(0).toUpperCase() || 'U'}
                              </span>
                            </div>
                            <span className="font-medium text-white">{user.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-zinc-300">
                          <Mail className="w-4 h-4 inline-block mr-1" />
                          {user.email}
                        </td>
                        <td className="p-4 hidden md:table-cell">
                          <Badge
                            type={user.role === 'admin' ? 'popular' : 'default'}
                            className={user.role === 'admin'
                              ? 'bg-purple-400/20 text-purple-400 border-purple-400/30'
                              : 'bg-zinc-700/50 text-zinc-300 border-zinc-600/50'}
                          >
                            {user.role === 'admin' ? (
                              <>
                                <Shield className="w-3 h-3 mr-1" /> Quản trị
                              </>
                            ) : (
                              <>
                                <UserIcon className="w-3 h-3 mr-1" /> Khách hàng
                              </>
                            )}
                          </Badge>
                        </td>
                        <td className="p-4 hidden lg:table-cell text-zinc-400">
                          {new Date(user.createdAt).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="p-4 text-right">
                          {user.role !== 'admin' && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDelete(user.id)}
                              className="text-red-400 hover:text-red-300"
                              aria-label={`Xoá ${user.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredUsers.length > 0 && (
              <div className="p-4 border-t border-zinc-800/50 flex items-center justify-between">
                <p className="text-sm text-zinc-400">
                  Hiển thị <span className="font-medium text-white">{filteredUsers.length}</span> / {users.length} người dùng
                </p>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}