import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, Phone, MapPin, AlertCircle, CheckCircle } from 'lucide-react';
import { customerRegister } from '../../services/api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Logo } from '../common/Logo';
import { pageContainer } from '../../lib/design';

export function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    address: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Mật khẩu không khớp!');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('Vui lòng đồng ý với điều khoản và chính sách bảo mật');
      return;
    }
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await customerRegister({
        email: form.email.trim(),
        name: form.name.trim(),
        password: form.password,
      });
      setSuccessMsg('Đăng ký thành công! Đang chuyển hướng...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Đăng ký thất bại');
    } finally {
      setIsLoading(false);
    }
  };

  const passwordStrength = (() => {
    let strength = 0;
    if (form.password.length >= 8) strength++;
    if (/[A-Z]/.test(form.password)) strength++;
    if (/[a-z]/.test(form.password)) strength++;
    if (/[0-9]/.test(form.password)) strength++;
    if (/[^A-Za-z0-9]/.test(form.password)) strength++;
    return strength;
  })();

  const strengthLabels = ['', 'Rất yếu', 'Yếu', 'Trung bình', 'Mạnh', 'Rất mạnh'];
  const strengthColors = ['', 'bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-lime-500', 'bg-clay-500'];

  return (
    <div className={pageContainer} style={{ paddingTop: '4rem' }}>
      <div className="max-w-xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex mb-6" aria-label="Ace Badminton - Trang chủ">
            <Logo variant="full" size="lg" showTagline={false} />
          </Link>
          <h1 className="font-display text-3xl font-bold text-white mb-2">Tạo tài khoản mới</h1>
          <p className="text-zinc-400">Đăng ký để mua sắm và nhận tư vấn AI miễn phí</p>
        </div>

        <Card variant="elevated" className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm" role="alert">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-clay-500/10 border border-clay-500/20 text-clay-400 text-sm" role="status">
                <CheckCircle className="w-5 h-5 flex-shrink-0" />
                {successMsg}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-5">
              <Input
                label="Họ và tên *"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="Nhập họ và tên"
                required
                autoComplete="name"
                leftIcon={<User className="w-5 h-5" />}
              />

              <Input
                label="Email *"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Nhập email"
                required
                autoComplete="email"
                leftIcon={<Mail className="w-5 h-5" />}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <Input
                label="Số điện thoại"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="Nhập số điện thoại"
                autoComplete="tel"
                leftIcon={<Phone className="w-5 h-5" />}
              />

              <Input
                label="Địa chỉ"
                name="address"
                type="text"
                value={form.address}
                onChange={handleChange}
                placeholder="Nhập địa chỉ"
                autoComplete="street-address"
                leftIcon={<MapPin className="w-5 h-5" />}
              />
            </div>

            <div className="relative">
              <Input
                label="Mật khẩu *"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                placeholder="Tối thiểu 6 ký tự"
                required
                autoComplete="new-password"
                minLength={6}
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

              {/* Password strength indicator */}
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1 h-1.5">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className="flex-1 rounded transition-colors"
                        style={{
                          backgroundColor: level <= passwordStrength ? strengthColors[passwordStrength] : 'transparent',
                          border: level <= passwordStrength ? 'none' : '1px solid',
                          borderColor: 'rgba(148, 163, 184, 0.3)',
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 text-right">
                    Độ an toàn: <span className="font-medium" style={{ color: strengthColors[passwordStrength] || 'inherit' }}>
                      {strengthLabels[passwordStrength] || 'Chưa nhập'}
                    </span>
                  </p>
                </div>
              )}
            </div>

            <Input
              label="Xác nhận mật khẩu *"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Nhập lại mật khẩu"
              required
              autoComplete="new-password"
              leftIcon={<Lock className="w-5 h-5" />}
              error={form.confirmPassword && form.password !== form.confirmPassword ? 'Mật khẩu không khớp' : undefined}
            />

            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="agreeTerms"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                required
                className="w-4 h-4 mt-0.5 accent-clay-500 rounded border-zinc-700 bg-zinc-900"
              />
              <label htmlFor="agreeTerms" className="text-sm text-zinc-300 leading-relaxed">
                Tôi đồng ý với{' '}
                <Link to="/terms" className="text-clay-400 hover:underline">Điều khoản</Link>
                {' '}và{' '}
                <Link to="/privacy" className="text-clay-400 hover:underline">Chính sách bảo mật</Link>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isLoading}
              disabled={!agreeTerms}
            >
              Đăng ký
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-zinc-400">
              Đã có tài khoản?{' '}
              <Link to="/login" className="font-medium text-clay-400 hover:text-clay-300 transition-colors">
                Đăng nhập
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}