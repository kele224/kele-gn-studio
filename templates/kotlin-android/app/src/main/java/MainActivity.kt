// {{APP_NAME}} — {{SIGNATURE}}
package {{APP_ID}}

import android.os.Bundle
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val tv = TextView(this).apply {
            text = "{{APP_NAME}}\nID : {{APP_ID}}\n\n{{SIGNATURE}}"
            textSize = 18f
            setPadding(48, 64, 48, 48)
        }
        setContentView(tv)
    }
}
