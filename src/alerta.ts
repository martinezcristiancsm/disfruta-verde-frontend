import { Alert as AlertNativo, Platform } from 'react-native';

export interface BotonAlerta {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

/**
 * react-native-web NO implementa Alert.alert (es literalmente un no-op:
 * "static alert() {}" en su código fuente), así que en la versión web de la app
 * ningún Alert.alert mostraba nada ni ejecutaba los onPress — los deletes con
 * confirmación quedaban rotos en PC/navegador aunque anduvieran bien en el celular.
 * Este wrapper usa el Alert nativo real en iOS/Android y confirm()/alert() del
 * navegador en web, para que el comportamiento sea el mismo en cualquier plataforma.
 */
function alertWeb(title: string, message?: string, botones?: BotonAlerta[]) {
  const texto = message ? `${title}\n\n${message}` : title;
  if (!botones || botones.length <= 1) {
    window.alert(texto);
    botones?.[0]?.onPress?.();
    return;
  }
  const cancelar = botones.find((b) => b.style === 'cancel');
  const confirmar = botones.find((b) => b.style !== 'cancel') ?? botones[botones.length - 1];
  if (window.confirm(texto)) {
    confirmar?.onPress?.();
  } else {
    cancelar?.onPress?.();
  }
}

const Alert = {
  alert(title: string, message?: string, botones?: BotonAlerta[]) {
    if (Platform.OS === 'web') {
      alertWeb(title, message, botones);
    } else {
      AlertNativo.alert(title, message, botones as any);
    }
  },
};

export default Alert;
