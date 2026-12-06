import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useUser } from '../../context/UserContext';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Logo } from '../common/Logo';
import { pageContainer } from '../../lib/design';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useUser();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    login(email, password)
      .then(() => {
        setIsLoading(false);
        navigate('/');
      })
      .catch((err) => {
        setIsLoading(false);
        setError(err.message || 'Đăng nhập thất bại');
      });
  };

  return (
    <div className={pageContainer} style={{ paddingTop: '4rem' }}>
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex mb-6" aria-label="Ace Badminton - Trang chủ">
            <Logo variant="full" size="lg" showTagline={false} />
          </Link>
          <h1 className="font-display text-3xl font-bold text-white mb-2">Chào mừng trở lại</h1>
          <p className="text-zinc-400">Đăng nhập để tiếp tục mua sắm</p>
        </div>

        <Card variant="elevated" className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm" role="alert">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                {error}
              </div>
            )}

            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email của bạn"
              required
              autoComplete="email"
              leftIcon={<Mail className="w-5 h-5" />}
              error={error && !email ? 'Vui lòng nhập email' : undefined}
            />

            <div className="relative">
              <Input
                label="Mật khẩu"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                required
                autoComplete="current-password"
                leftIcon={<Lock className="w-5 h-5" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-zinc-400 hover:text-white transition-colors"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-clay-500 rounded border-zinc-700 bg-zinc-900"
                />
                <span className="text-sm text-zinc-300">Ghi nhớ đăng nhập</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-clay-400 hover:text-clay-300 transition-colors"
              >
                Quên mật khẩu?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isLoading}
            >
              Đăng nhập
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-zinc-400">
              Chưa có tài khoản?{' '}
              <Link to="/register" className="font-medium text-clay-400 hover:text-clay-300 transition-colors">
                Đăng ký ngay
              </Link>
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-zinc-800/50">
            <p className="text-xs text-zinc-500 text-center">
              Khi đăng nhập, bạn đồng ý với{' '}
              <Link to="/terms" className="text-clay-400 hover:underline">Điều khoản</Link>
              {' '}và{' '}
              <Link to="/privacy" className="text-clay-400 hover:underline">Chính sách bảo mật</Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}