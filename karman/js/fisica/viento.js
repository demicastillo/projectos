// Viento medio con perfil de altura + turbulencia que viaja con el aire.
function hash(n) {
  n = (n << 13) ^ n;
  return 1 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824;
}
function ruido(x) {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return hash(i) * (1 - u) + hash(i + 1) * u;
}

export const CLIMAS = {
  calmo: { nombre: 'Calmo', viento: 0, turbulencia: 0 },
  brisa: { nombre: 'Brisa', viento: -5, turbulencia: 0.8 },
  ventoso: { nombre: 'Ventoso', viento: -11, turbulencia: 2.4 },
};

export class Viento {
  constructor(clima = CLIMAS.calmo) { this.clima = clima; this.t = 0; }
  avanzar(dt) { this.t += dt; }
  // Devuelve [componente horizontal, vertical] en m/s. h = altura sobre el suelo.
  en(x, h, salida) {
    const { viento, turbulencia } = this.clima;
    const hh = Math.max(0.5, h);
    // Capa límite: ley de potencia hasta 600 m y crecimiento suave arriba.
    const perfil = Math.min(1.9, Math.pow(hh / 10, 0.16)) * (1 + Math.max(0, hh - 600) / 9000);
    const media = viento * perfil;
    let gx = 0, gy = 0;
    if (turbulencia > 0) {
      const s = turbulencia * (hh < 1500 ? 1 : Math.max(0.25, 1 - (hh - 1500) / 4000));
      const xa = x - media * this.t;
      const L = Math.min(400, 60 + hh * 0.7); // las ráfagas son más chicas cerca del piso
      const deriva = this.t * 0.05;
      gx = s * (ruido(xa / L + deriva) + 0.5 * ruido(xa / (L * 0.31) + 91.7));
      gy = s * 0.8 * Math.min(1, hh / 25) * (ruido(xa / (L * 0.8) + 512.3 + deriva) + 0.5 * ruido(xa / (L * 0.23) + 37.1));
    }
    salida[0] = media + gx + (this.golpe ? this.golpe[0] : 0);
    salida[1] = gy + (this.golpe ? this.golpe[1] : 0);
    return salida;
  }
}
