# Sistema_Solar_Shaders
Esta práctica es una ampliación del Sistema Solar original, centrada en el uso de shaders para mejorar el realismo visual y aplicar técnicas avanzadas de gráficos por computador.

Shader para el Sol:
Se ha añadido un shader que genera un efecto dinámico en la superficie del Sol, simulando turbulencias y variaciones de brillo.

Tierra con texturas de día y noche + atmósfera:
La Tierra ahora utiliza dos texturas distintas (día y noche) que se combinan según la iluminación del Sol mediante un shader propio.
Además, se ha implementado un shader de atmósfera basado en el efecto Fresnel, añadiendo un halo azulado alrededor del planeta.

Fondo de nebulosa generado con shaders:
Se ha reemplazado el fondo estático por un shader que genera una nebulosa, aportando mayor profundidad y dinamismo a la escena.

Anillos de Saturno con shader personalizado:
Los anillos se han construido mediante geometría manual y un shader que aplica bandas, ruido y transparencia progresiva, logrando un efecto más realista respecto a la versión original.

Estos shaders han sido desarrollados motivados por la necesidad de mejorar la estética y explorar la capacidad de GLSL dentro de Three.js.